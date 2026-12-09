import { DecimalPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox } from '@algures/components';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../../../core/api-url';
import { apiErrorMessage } from '../../../../core/api-error';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { CrudRow } from '../../../crud/crud.models';

interface Classification { id: number; name: string; abbreviation: string; performance: number }
interface CourseSubject { id: number; name: string; description: string | null; workload: number | null; classifications: Classification[] }
interface Option { id: number; name: string; abbreviation?: string }
type Mode = { kind: 'new'; subject: CourseSubject } | { kind: 'existing'; subject: CourseSubject } | { kind: 'list'; subject: CourseSubject };

const FIELD = 'h-9 w-full rounded-[7px] border border-line bg-card px-3 text-[12px] outline-none focus:border-unip';

/**
 * Atividades socioeducativas do curso (o painel do "detalhe" do legado): incluir atividades da base,
 * tirar do curso e, por atividade, cadastrar classificação nova, ligar uma existente com a performance
 * mínima e editar/remover as classificações já ligadas.
 */
@Component({
  selector: 'app-course-subjects',
  standalone: true,
  imports: [FormsModule, DecimalPipe, InputComponent, SelectBox],
  template: `
    <div class="flex flex-col gap-4 p-5 text-[12px]" data-testid="course-subjects">
      <div class="flex items-end gap-2">
        <alg-select-box class="min-w-0 flex-1" mode="floating-label" label="Atividade Socioeducativa" placeholder="Procurar na base de dados" dropdown-parent="body" [multiple]="true" [filter]="true" [data]="available()" field-value="id" field-text="name" [(ngModel)]="toAdd" data-testid="subjects-add-select" />
        <button type="button" [class]="ui.btnPrimary" [disabled]="busy() || !toAdd.length" (click)="addSubjects()" data-testid="subjects-add">Adicionar</button>
      </div>
      @if (error()) {<p class="m-0 rounded-lg bg-bad-bg p-3 text-[11px] text-bad" role="alert">{{ error() }}</p>}
      @if (loading()) {<div [class]="ui.state"><span [class]="ui.spinner"></span> Carregando…</div>}
      @else if (!subjects().length) {<p class="m-0 text-ink-3">Nenhuma atividade socioeducativa neste curso.</p>}
      @else {
        <div class="overflow-x-auto rounded-[10px] border border-line">
          <table class="w-full border-collapse text-left text-[11.5px]">
            <thead><tr class="border-b border-line bg-soft/60 text-[9.5px] uppercase tracking-[.05em] text-ink-3">
              <th class="px-3 py-2 font-semibold">Nome</th><th class="px-3 py-2 font-semibold">Classificações</th><th class="px-3 py-2 text-right font-semibold">Ações</th>
            </tr></thead>
            <tbody>
              @for (subject of subjects(); track subject.id) {
                <tr class="border-b border-line last:border-b-0" [attr.data-testid]="'course-subject-' + subject.id">
                  <td class="px-3 py-2 font-semibold">{{ subject.name }}</td>
                  <td class="px-3 py-2"><div class="flex flex-wrap gap-1">
                    @for (item of subject.classifications; track item.id) {<span [class]="tag('b')" [title]="item.name">{{ item.abbreviation }} · {{ item.performance | number: '1.0-2' }}%</span>}
                    @empty {<span class="text-ink-3">—</span>}
                  </div></td>
                  <td class="px-3 py-2"><div class="flex justify-end gap-1">
                    <button type="button" [class]="ui.btnOutline + ' min-h-7 px-2 text-[10.5px]'" (click)="open('new', subject)" [attr.data-testid]="'classify-new-' + subject.id">Nova</button>
                    <button type="button" [class]="ui.btnOutline + ' min-h-7 px-2 text-[10.5px]'" (click)="open('existing', subject)" [attr.data-testid]="'classify-existing-' + subject.id">Existente</button>
                    <button type="button" [class]="ui.btnOutline + ' min-h-7 px-2 text-[10.5px]'" (click)="open('list', subject)" [attr.data-testid]="'classify-list-' + subject.id">Editar</button>
                    <button type="button" class="inline-grid size-7 place-items-center rounded-[7px] border border-line bg-card text-bad cursor-pointer hover:border-bad" title="Remover do curso" (click)="removeSubject(subject)" [attr.data-testid]="'subject-remove-' + subject.id"><svg class="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M4 7h16M9 7V4h6v3m-9 0 1 14h10l1-14"/></svg></button>
                  </div></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (mode(); as current) {
        <section class="grid gap-3 rounded-[10px] border border-line p-4" data-testid="classify-panel">
          <div class="flex items-center justify-between">
            <h3 class="m-0 text-[12.5px] font-bold">{{ panelTitle(current) }}</h3>
            <button type="button" [class]="ui.btnLink" (click)="mode.set(null)">Fechar</button>
          </div>
          @switch (current.kind) {
            @case ('new') {
              <alg-input mode="floating-label" label="Nome *" placeholder="Nome da Classificação" maxlength="50" [ngModel]="draft.name" (ngModelChange)="draft.name = upper($event)" data-testid="classify-name" />
              <div class="grid grid-cols-2 gap-3">
                <alg-input mode="floating-label" label="Código Classificação *" placeholder="Ex.: PL" maxlength="10" [ngModel]="draft.abbreviation" (ngModelChange)="draft.abbreviation = upper($event)" data-testid="classify-abbreviation" />
                <alg-input mode="floating-label" label="Performance (%) *" placeholder="Ex.: 80.5" [(ngModel)]="draft.performance" data-testid="classify-performance" />
              </div>
              <label><span class="mb-1 block text-[10px] font-semibold uppercase tracking-[.045em] text-ink-3">Descrição *</span>
                <textarea [class]="field + ' h-24 py-2'" placeholder="Informe uma breve descrição." [(ngModel)]="draft.description" data-testid="classify-description"></textarea></label>
            }
            @case ('existing') {
              <alg-select-box mode="floating-label" label="Classificação *" placeholder="Selecione" dropdown-parent="body" [filter]="true" [data]="classificationOptions()" field-value="id" field-text="name" [(ngModel)]="existingId" data-testid="classify-select" />
              <alg-input mode="floating-label" label="Performance (%) *" placeholder="Ex.: 80.5" [(ngModel)]="draft.performance" data-testid="classify-performance" />
            }
            @case ('list') {
              @for (item of current.subject.classifications; track item.id) {
                <div class="grid grid-cols-[minmax(0,1fr)_110px_auto_auto] items-center gap-2" [attr.data-testid]="'classify-row-' + item.id">
                  <span class="min-w-0"><strong class="block truncate">{{ item.name }}</strong><small class="text-ink-3">{{ item.abbreviation }}</small></span>
                  <input [class]="field" type="text" inputmode="decimal" [ngModel]="performances[item.id]" (ngModelChange)="performances[item.id] = $event" [attr.aria-label]="'Performance de ' + item.name">
                  <button type="button" [class]="ui.btnOutline + ' min-h-8 px-2 text-[10.5px]'" [disabled]="busy()" (click)="savePerformance(current.subject, item)">Salvar</button>
                  <button type="button" class="inline-grid size-8 place-items-center rounded-[7px] border border-line bg-card text-bad cursor-pointer hover:border-bad" title="Remover" (click)="removeClassification(current.subject, item)"><svg class="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M4 7h16M9 7V4h6v3m-9 0 1 14h10l1-14"/></svg></button>
                </div>
              } @empty {<p class="m-0 text-ink-3">Não há classificações para esta Atividade Socioeducativa.</p>}
            }
          }
          @if (formError()) {<p class="m-0 text-[11px] text-bad" role="alert" data-testid="classify-error">{{ formError() }}</p>}
          @if (current.kind !== 'list') {
            <div class="flex justify-end"><button type="button" [class]="ui.btnPrimary" [disabled]="busy()" (click)="saveClassification(current)" data-testid="classify-save">{{ busy() ? 'Salvando…' : 'Salvar' }}</button></div>
          }
        </section>
      }
    </div>
  `,
})
export class CourseSubjectsComponent implements OnInit {
  readonly ui = ui;
  readonly tag = tag;
  readonly field = FIELD;
  readonly row = input.required<CrudRow>();
  readonly changed = output<void>();

  private readonly api = inject(ApiResource);
  private readonly http = inject(HttpClient);
  private readonly confirm = inject(ConfirmService);

  readonly subjects = signal<CourseSubject[]>([]);
  readonly allSubjects = signal<Option[]>([]);
  readonly classifications = signal<Option[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly formError = signal('');
  readonly mode = signal<Mode | null>(null);
  toAdd: number[] = [];
  existingId: number | null = null;
  draft = { name: '', abbreviation: '', performance: '', description: '' };
  performances: Record<number, string> = {};

  readonly available = computed(() => {
    const linked = new Set(this.subjects().map(subject => subject.id));
    return this.allSubjects().filter(subject => !linked.has(subject.id));
  });
  readonly classificationOptions = computed(() => {
    const current = this.mode();
    const linked = new Set((current?.subject.classifications ?? []).map(item => item.id));
    return this.classifications().filter(item => !linked.has(item.id)).map(item => ({ ...item, name: `${item.name} (${item.abbreviation})` }));
  });

  private get courseId(): number { return Number(this.row()['id']); }

  async ngOnInit(): Promise<void> {
    const [subjects, classifications] = await Promise.all([
      this.api.all<Option>('subjects', { active: 1 }).catch(() => []),
      this.api.all<Option>('classifications', { active: 1 }).catch(() => []),
      this.reload(),
    ]);
    this.allSubjects.set(subjects);
    this.classifications.set(classifications);
  }

  async reload(): Promise<void> {
    this.loading.set(true);
    try {
      const rows = await this.api.get<CourseSubject[]>(`courses/${this.courseId}/subjects`);
      this.subjects.set(rows);
      const current = this.mode();
      if (current) {
        const subject = rows.find(item => item.id === current.subject.id);
        this.mode.set(subject ? { ...current, subject } : null);
        if (subject && current.kind === 'list') this.fillPerformances(subject);
      }
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'Não foi possível carregar as atividades do curso.'));
    } finally {
      this.loading.set(false);
    }
  }

  panelTitle(mode: Mode): string {
    return { new: 'Cadastrar Classificação', existing: 'Adicionar Classificação', list: 'Editar Classificações' }[mode.kind] + ' | ' + mode.subject.name;
  }

  upper(value: string): string { return String(value ?? '').toLocaleUpperCase('pt-BR'); }

  open(kind: Mode['kind'], subject: CourseSubject): void {
    this.formError.set('');
    this.draft = { name: '', abbreviation: '', performance: '', description: '' };
    this.existingId = null;
    if (kind === 'list') this.fillPerformances(subject);
    this.mode.set({ kind, subject } as Mode);
  }

  private fillPerformances(subject: CourseSubject): void {
    this.performances = Object.fromEntries(subject.classifications.map(item => [item.id, String(item.performance)]));
  }

  async addSubjects(): Promise<void> {
    if (!this.toAdd.length) return;
    await this.act(async () => {
      for (const subject of this.toAdd) await firstValueFrom(this.http.put(apiUrl(`courses/${this.courseId}/subjects/${subject}`), {}));
      this.toAdd = [];
    });
  }

  async removeSubject(subject: CourseSubject): Promise<void> {
    if (!await this.confirm.ask({ title: `Remover Atividade Socioeducativa | ${subject.name}`, message: 'Realmente deseja remover esta Atividade Socioeducativa do curso?', confirmLabel: 'Remover', danger: true })) return;
    await this.act(() => firstValueFrom(this.http.delete(apiUrl(`courses/${this.courseId}/subjects/${subject.id}`))));
  }

  private performanceError(value: string): string {
    const normalized = String(value ?? '').trim().replace(',', '.');
    if (!normalized) return 'Informe a performance para atingir essa classificação.';
    if (!/^\d{1,2}(\.\d{1,2})?$|^100(\.0{1,2})?$/.test(normalized)) return 'Informe corretamente a porcentagem no formato 99.99.';
    return '';
  }

  async saveClassification(mode: Mode): Promise<void> {
    const performanceProblem = this.performanceError(this.draft.performance);
    const performance = Number(String(this.draft.performance).replace(',', '.'));
    if (mode.kind === 'new') {
      const problem = !this.draft.name.trim() ? 'Você deve informar o nome.' : !this.draft.abbreviation.trim() ? 'Você deve informar o código da classificação.' : performanceProblem || (!this.draft.description.trim() ? 'Você deve informar a descrição.' : '');
      this.formError.set(problem);
      if (problem) return;
      await this.act(() => this.api.create(`subjects/${mode.subject.id}/courses/${this.courseId}/classifications`, {
        name: this.draft.name.trim(), abbreviation: this.draft.abbreviation.trim(), description: this.draft.description.trim(), performance,
      }).then(() => this.api.all<Option>('classifications', { active: 1 }).then(list => this.classifications.set(list))), true);
    } else if (mode.kind === 'existing') {
      const problem = !this.existingId ? 'Você deve informar a classificação.' : performanceProblem;
      this.formError.set(problem);
      if (problem) return;
      await this.act(() => firstValueFrom(this.http.put(apiUrl(`subjects/${mode.subject.id}/courses/${this.courseId}/classifications/${this.existingId}`), { performance })), true);
    }
  }

  async savePerformance(subject: CourseSubject, item: Classification): Promise<void> {
    const value = this.performances[item.id];
    const problem = this.performanceError(value);
    this.formError.set(problem);
    if (problem) return;
    await this.act(() => firstValueFrom(this.http.put(apiUrl(`subjects/${subject.id}/courses/${this.courseId}/classifications/${item.id}`), { performance: Number(String(value).replace(',', '.')) })));
  }

  async removeClassification(subject: CourseSubject, item: Classification): Promise<void> {
    if (!await this.confirm.ask({ title: `Remover Classificação | ${item.name}`, message: 'Realmente deseja remover esta classificação da Atividade Socioeducativa neste curso?', confirmLabel: 'Remover', danger: true })) return;
    await this.act(() => firstValueFrom(this.http.delete(apiUrl(`subjects/${subject.id}/courses/${this.courseId}/classifications/${item.id}`))));
  }

  private async act(work: () => Promise<unknown>, closePanel = false): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    this.formError.set('');
    try {
      await work();
      if (closePanel) this.mode.set(null);
      await this.reload();
      this.changed.emit();
    } catch (error) {
      const message = apiErrorMessage(error, 'Não foi possível concluir.');
      if (this.mode()) this.formError.set(message); else this.error.set(message);
    } finally {
      this.busy.set(false);
    }
  }
}

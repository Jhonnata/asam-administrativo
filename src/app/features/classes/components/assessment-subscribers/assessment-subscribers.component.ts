import { ChangeDetectorRef, Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { shortDate } from '../../../../core/format';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudOption } from '../../../crud/crud.models';
import { PublicId } from '../../../../core/public-id';

type Row = Record<string, any>;

/**
 * Aprendizes de uma avaliação da turma. `knowledge` = teste de conhecimento aplicado (`overview.asideKnowledge`:
 * concluído, pontuação e remover); `exam` = lista de avaliação avulsa (`overview.asideExam`: nota editável).
 * Os dois adicionam aprendizes da turma.
 */
@Component({
  selector: 'app-assessment-subscribers',
  standalone: true,
  imports: [FormsModule, SelectBox],
  template: `
    <div [class]="ui.asideBody" data-testid="assessment-subscribers">
      @if (notice()) {<div [class]="ui.notice" role="status">{{ notice() }}</div>}
      @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
      @if (canWrite()) {
        <div class="flex flex-wrap items-end gap-2">
          <div class="min-w-64 flex-1">
            <alg-select-box mode="floating-label" label="Adicionar aprendiz(es)" placeholder="Selecione..." dropdown-parent="body" [multiple]="true" [filter]="true"
                            [data]="missing()" field-value="id" field-text="text" name="add" [(ngModel)]="toAdd" data-testid="assessment-add-select" />
          </div>
          <button type="button" [class]="ui.btnOutline" [disabled]="!toAdd.length" (click)="add()" data-testid="assessment-add">Adicionar</button>
        </div>
      }
      <table class="w-full border-collapse text-[12.5px]">
        <thead>
          <tr class="text-left text-[10.5px] uppercase tracking-[.04em] text-ink-3">
            <th class="py-2 pr-2">Aprendiz</th>
            @if (kind() === 'knowledge') {<th class="w-28 py-2 text-center">Concluído</th><th class="w-24 py-2 text-center">Pontuação</th>}
            @else {<th class="w-28 py-2 text-center">Nota (até {{ maxGrade() ?? '—' }})</th>}
            <th class="w-10"></th>
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track key(row)) {
            <tr class="border-t border-line">
              <td class="py-2 pr-2"><div class="font-medium text-ink">{{ person(row)['name'] }}</div><div class="text-[11px] text-ink-3">{{ person(row)['cpf'] ?? '___.___.___-__' }}</div></td>
              @if (kind() === 'knowledge') {
                <td class="py-2 text-center">{{ row['finished'] ? 'Sim · ' + date(row['finished_at']) : 'Não' }}</td>
                <td class="py-2 text-center font-semibold">{{ row['score'] ?? '—' }}</td>
              } @else {
                <td class="py-2 text-center">
                  <input type="number" min="0" step="0.1" class="h-8 w-20 rounded-md border border-line bg-surface px-2 text-center text-[12.5px] text-ink outline-none focus:border-unip"
                         [disabled]="!canWrite()" [ngModel]="row['grade']" (change)="grade(row, $any($event.target).value)" [attr.data-testid]="'grade-' + person(row)['id']" />
                </td>
              }
              <td class="py-2 text-right">@if (canWrite()) {<button type="button" [class]="ui.btnIcon" title="Remover" (click)="remove(row)" [attr.data-testid]="'assessment-remove-' + person(row)['id']"><i class="pli-trash" aria-hidden="true"></i></button>}</td>
            </tr>
          } @empty {<tr><td colspan="4" class="py-6 text-center text-ink-3">{{ loading() ? 'Carregando…' : 'Nenhum aprendiz nesta avaliação.' }}</td></tr>}
        </tbody>
      </table>
    </div>
    <div [class]="ui.asideFooter"><button type="button" [class]="ui.btnOutline" (click)="aside.close('custom')">Voltar</button></div>
  `,
})
export class AssessmentSubscribersComponent implements OnInit {
  readonly ui = ui;
  readonly kind = input.required<'knowledge' | 'exam'>();
  /** uuid da aplicação ou id da prova. */
  readonly assessmentId = input.required<string>();
  readonly classId = input.required<PublicId>();
  readonly maxGrade = input<number | null>(null);
  readonly changed = output<void>();
  readonly aside = inject(AsideService);
  private readonly api = inject(ApiResource);
  private readonly auth = inject(AuthStore);
  private readonly confirm = inject(ConfirmService);
  private readonly changes = inject(ChangeDetectorRef);

  toAdd: number[] = [];
  readonly rows = signal<Row[]>([]);
  readonly subscribers = signal<CrudOption[]>([]);
  readonly missing = computed(() => { const inside = new Set(this.rows().map(row => this.person(row)['id'])); return this.subscribers().filter(option => !inside.has(option.id)); });
  readonly loading = signal(true);
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly canWrite = computed(() => this.auth.can()('classes', 'update'));
  private readonly base = computed(() => (this.kind() === 'knowledge' ? `knowledge-tests/class-applications/${this.assessmentId()}/subscribers` : `exams/${this.assessmentId()}/subscribers`));

  person(row: Row): Row { return row['apprentice'] ?? {}; }
  key(row: Row): string { return String(row['uuid'] ?? this.person(row)['id']); }
  date(value: unknown): string { return shortDate(value); }

  async ngOnInit(): Promise<void> {
    await this.load();
    try {
      const subscribers = await this.api.get<Row[]>(`classes/${this.classId()}/subscribers`, { all: 1 });
      this.subscribers.set(subscribers.map(row => ({ id: row['apprentice']['id'], text: row['apprentice']['name'] })));
    } catch { /* a avaliação continua utilizável sem a busca de inscritos */ }
    this.changes.markForCheck();
  }

  async add(): Promise<void> {
    const ids = [...this.toAdd];
    await this.write(() => this.api.create(this.base(), { apprentice_ids: ids }), 'Aprendiz(es) adicionado(s).');
    this.toAdd = [];
  }

  async grade(row: Row, value: string): Promise<void> {
    if (value === '') return;
    await this.write(() => this.api.update(this.base(), this.person(row)['id'], { grade: Number(value) }), 'Nota salva.');
  }

  async remove(row: Row): Promise<void> {
    if (!await this.confirm.ask({ title: 'Remover aprendiz', message: `Remover ${this.person(row)['name']} desta avaliação?`, confirmLabel: 'Remover', danger: true })) return;
    await this.write(() => this.api.remove(this.base(), this.kind() === 'knowledge' ? row['uuid'] : this.person(row)['id']), 'Aprendiz removido da avaliação.');
  }

  private async write(action: () => Promise<unknown>, message: string): Promise<void> {
    this.error.set(null);
    this.notice.set(null);
    try {
      await action();
      this.notice.set(message);
      this.changed.emit();
      await this.load();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
    this.changes.markForCheck();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set(await this.api.get<Row[]>(this.base()));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
      this.changes.markForCheck();
    }
  }
}

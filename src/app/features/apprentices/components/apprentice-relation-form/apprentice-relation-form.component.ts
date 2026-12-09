import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgTemplateOutlet } from '@angular/common';
import { InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { PublicId } from '../../../../core/public-id';

export type RelationKind = 'contracts' | 'schools' | 'contacts' | 'activities' | 'occurrences';
type Row = Record<string, unknown>;
interface Option { id: string | number; text: string }

/** Listas do legado (apprentice.relationships.js / apprentice.documents.js). */
export const CONTRACT_STATUS: Option[] = [
  { id: 'EA', text: 'Em Andamento' }, { id: 'A', text: 'Aguardando' }, { id: 'DI', text: 'Dispensa (Insatisfação)' }, { id: 'DC', text: 'Dispensa (Cadeira)' },
  { id: 'E', text: 'Efetivação' }, { id: 'PI', text: 'Pedido (Insatisfação)' }, { id: 'PIC', text: 'Pedido (Insatisfação - Cadeira)' }, { id: 'TC', text: 'Término de Contrato' },
];
export const DEPARTMENTS: Option[] = ['Administrativo', 'Comercial', 'Hotelaria - Turismo e Hospitalidade', 'Operacional'].map(value => ({ id: value, text: value }));
export const ACTIVITY_CATEGORIES: Option[] = [{ id: 'TI', text: 'Informática' }, { id: 'I', text: 'Idioma' }, { id: 'C', text: 'Curso Profissionalizante' }];

const TITLES: Record<RelationKind, string> = { contracts: 'Contrato', schools: 'Escola', contacts: 'Contato', activities: 'Atividade complementar', occurrences: 'Ocorrência' };
const str = (value: unknown) => (value === null || value === undefined ? '' : String(value));
const day = (value: unknown) => str(value).slice(0, 10);

/**
 * Cadastro e edição dos vínculos do aprendiz, com os campos dos diálogos do legado:
 * contrato (empresa, período, status, departamento, folha ASAM, turmas, observações), escola
 * (escola, escolaridade de referência, período, turma, série, ano, observações), contato,
 * atividade complementar (nome, emitido por, categoria, período, duração, observações) e
 * ocorrência (pendências, lista de presença ou turma/atividade socioeducativa, observações).
 */
@Component({
  selector: 'app-apprentice-relation-form',
  standalone: true,
  imports: [NgTemplateOutlet, FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  template: `
    <form class="flex flex-col gap-3 p-5 text-[12px]" (ngSubmit)="save()" data-testid="relation-form">
      @switch (kind()) {
        @case ('contracts') {
          <alg-select-box mode="floating-label" label="Empresa *" placeholder="Procure a empresa" dropdown-parent="body" [filter]="true" field-value="id" field-text="name" [data]="partners()" [(ngModel)]="v['partner_id']" name="partner" [disabled]="editing()" data-testid="relation-partner" />
          <div class="grid grid-cols-2 gap-3"><alg-input mode="floating-label" label="Data início *" type="date" [(ngModel)]="v['started_at']" name="started" /><alg-input mode="floating-label" label="Data término" type="date" [(ngModel)]="v['ended_at']" name="ended" /></div>
          <alg-select-box mode="floating-label" label="Status" dropdown-parent="body" field-value="id" field-text="text" [data]="contractStatus" [(ngModel)]="v['status']" name="status" data-testid="relation-status" />
          <alg-select-box mode="floating-label" label="Departamento" dropdown-parent="body" field-value="id" field-text="text" [data]="departments" [(ngModel)]="v['department']" name="department" />
          <label class="flex items-center gap-2"><alg-toggle-switch [(ngModel)]="v['payroll']" name="payroll" /> <span class="font-semibold text-ink-2">Folha ASAM?</span></label>
          <alg-select-box mode="floating-label" label="Turma" placeholder="Selecione as turmas" dropdown-parent="body" [multiple]="true" [filter]="true" field-value="identifier" field-text="name" [data]="classes()" [(ngModel)]="v['classes']" name="classes" data-testid="relation-classes" />
          <ng-container *ngTemplateOutlet="note; context: { key: 'note', label: 'Observações' }" />
        }
        @case ('schools') {
          <alg-select-box mode="floating-label" label="Selecionar escola *" placeholder="Procure a escola" dropdown-parent="body" [filter]="true" field-value="id" field-text="name" [data]="schools()" [(ngModel)]="v['school_id']" name="school" [disabled]="editing()" data-testid="relation-school" />
          <alg-select-box mode="floating-label" label="Escolaridade de referência *" dropdown-parent="body" [filter]="true" field-value="id" field-text="name" [data]="educations()" [(ngModel)]="v['education_id']" name="education" data-testid="relation-education" />
          <div class="grid grid-cols-2 gap-3"><alg-input mode="floating-label" label="Data início" type="date" [(ngModel)]="v['started_at']" name="started" /><alg-input mode="floating-label" label="Data término" type="date" [(ngModel)]="v['ended_at']" name="ended" /></div>
          <div class="grid grid-cols-3 gap-3"><alg-input mode="floating-label" label="Turma" [(ngModel)]="v['class']" name="class" /><alg-input mode="floating-label" label="Série" [(ngModel)]="v['grade']" name="grade" /><alg-input mode="floating-label" label="Ano" type="number" [(ngModel)]="v['year']" name="year" /></div>
          <ng-container *ngTemplateOutlet="note; context: { key: 'note', label: 'Observações' }" />
        }
        @case ('contacts') {
          <alg-input mode="floating-label" label="Nome *" [(ngModel)]="v['name']" name="name" data-testid="relation-name" />
          <alg-input mode="floating-label" label="Parentesco" placeholder="Grau de parentesco" [(ngModel)]="v['kinship']" name="kinship" />
          <alg-input mode="floating-label" label="E-mail" type="email" [(ngModel)]="v['email']" name="email" />
          <div class="grid grid-cols-2 gap-3"><alg-input mode="floating-label" label="Telefone" [(ngModel)]="v['phone']" name="phone" /><alg-input mode="floating-label" label="Celular" [(ngModel)]="v['cell_phone']" name="cell" /></div>
        }
        @case ('activities') {
          <alg-input mode="floating-label" label="Nome *" placeholder="Informe o nome da atividade" [(ngModel)]="v['name']" name="name" data-testid="relation-name" />
          <alg-input mode="floating-label" label="Emitido por *" placeholder="Local onde realizou a atividade" [(ngModel)]="v['issuer']" name="issuer" data-testid="relation-issuer" />
          <alg-select-box mode="floating-label" label="Categoria" dropdown-parent="body" field-value="id" field-text="text" [data]="categories" [(ngModel)]="v['category']" name="category" data-testid="relation-category" />
          <div class="grid grid-cols-2 gap-3"><alg-input mode="floating-label" label="Data início" type="date" [(ngModel)]="v['started_at']" name="started" /><alg-input mode="floating-label" label="Data término" type="date" [(ngModel)]="v['ended_at']" name="ended" /></div>
          <alg-input mode="floating-label" label="Duração *" placeholder="ex.: 1 ano e 2 meses" [(ngModel)]="v['duration']" name="duration" data-testid="relation-duration" />
          <ng-container *ngTemplateOutlet="note; context: { key: 'description', label: 'Observações' }" />
        }
        @case ('occurrences') {
          <alg-select-box mode="floating-label" label="Pendências *" placeholder="Selecione ou digite abaixo" dropdown-parent="body" [multiple]="true" [filter]="true" field-value="id" field-text="text" [data]="pendencyOptions()" [(ngModel)]="v['pendencies']" name="pendencies" data-testid="relation-pendencies" />
          <div class="flex gap-2"><input class="h-8 min-w-0 flex-1 rounded-[7px] border border-line bg-card px-3 text-[11.5px] outline-none focus:border-unip" placeholder="Nova pendência" [(ngModel)]="pendencyDraft" name="pendencyDraft" (keydown.enter)="addPendency($event)" data-testid="relation-pendency-new"><button type="button" [class]="ui.btnOutline + ' min-h-8 px-2.5 text-[10.5px]'" (click)="addPendency()">Adicionar</button></div>
          @if (!editing()) {
            <div class="inline-flex self-start rounded-[8px] border border-line bg-soft p-0.5" role="tablist">
              <button type="button" role="tab" [attr.aria-selected]="origin() === 'sheet'" [class]="'rounded-[6px] border-0 px-3 py-1 text-[11px] font-semibold cursor-pointer ' + (origin() === 'sheet' ? 'bg-card text-unip shadow-sm' : 'bg-transparent text-ink-3')" (click)="origin.set('sheet')">Lista de presença</button>
              <button type="button" role="tab" [attr.aria-selected]="origin() === 'other'" [class]="'rounded-[6px] border-0 px-3 py-1 text-[11px] font-semibold cursor-pointer ' + (origin() === 'other' ? 'bg-card text-unip shadow-sm' : 'bg-transparent text-ink-3')" (click)="origin.set('other')">Outras opções</button>
            </div>
            @if (origin() === 'sheet') {
              <alg-select-box mode="floating-label" label="Lista de presença" placeholder="Selecione a aula" dropdown-parent="body" [filter]="true" field-value="id" field-text="text" [data]="sheets()" [(ngModel)]="v['sheet_id']" name="sheet" data-testid="relation-sheet" />
            } @else {
              <alg-select-box mode="floating-label" label="Turma" dropdown-parent="body" [filter]="true" field-value="id" field-text="name" [data]="classes()" [ngModel]="v['class_id']" (ngModelChange)="classChanged($event)" name="classId" data-testid="relation-class" />
              <alg-select-box mode="floating-label" label="Atividade socioeducativa" dropdown-parent="body" [filter]="true" field-value="id" field-text="subject_name" [data]="classrooms()" [(ngModel)]="v['classroom_id']" name="classroom" data-testid="relation-classroom" />
            }
          }
          <ng-container *ngTemplateOutlet="note; context: { key: 'note', label: 'Observações' }" />
        }
      }
      <ng-template #note let-key="key" let-label="label">
        <label class="block"><span class="mb-1 block text-[10px] font-semibold uppercase tracking-[.05em] text-ink-3">{{ label }}</span>
          <textarea class="min-h-24 w-full rounded-[7px] border border-line bg-card px-3 py-2 text-[12px] outline-none focus:border-unip" [(ngModel)]="v[key]" [name]="key" placeholder="Informe uma breve descrição."></textarea></label>
      </ng-template>
      @if (error()) { <p class="m-0 rounded-lg bg-bad-bg p-3 text-[11px] text-bad" role="alert" data-testid="relation-error">{{ error() }}</p> }
      <div class="flex justify-end gap-2 pt-1"><button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="relation-save">{{ saving() ? 'Salvando…' : 'Salvar' }}</button></div>
    </form>
  `,
})
export class ApprenticeRelationFormComponent implements OnInit {
  readonly ui = ui;
  readonly kind = input.required<RelationKind>();
  readonly apprenticeId = input.required<string>();
  /** Registro da aba (snake_case) quando é edição. */
  readonly record = input<Row | null>(null);
  readonly saved = output<void>();
  private readonly api = inject(ApiResource);
  readonly contractStatus = CONTRACT_STATUS;
  readonly departments = DEPARTMENTS;
  readonly categories = ACTIVITY_CATEGORIES;
  readonly editing = computed(() => Boolean(this.record()));
  readonly saving = signal(false);
  readonly error = signal('');
  readonly origin = signal<'sheet' | 'other'>('sheet');
  readonly partners = signal<Row[]>([]);
  readonly classes = signal<Row[]>([]);
  readonly schools = signal<Row[]>([]);
  readonly educations = signal<Row[]>([]);
  readonly sheets = signal<Option[]>([]);
  readonly classrooms = signal<Row[]>([]);
  readonly pendencyOptions = signal<Option[]>([]);
  pendencyDraft = '';
  /** Valores do formulário, já com os nomes da v2. */
  v: Record<string, unknown> = {};

  static title(kind: RelationKind, editing: boolean): string { return `${editing ? 'Editar' : 'Adicionar'} ${TITLES[kind].toLocaleLowerCase('pt-BR')}`; }

  ngOnInit(): void {
    const r = this.record() ?? {};
    const kind = this.kind();
    if (kind === 'contracts') {
      this.v = { partner_id: r['partner_id'] ?? null, started_at: day(r['started_at']), ended_at: day(r['ended_at']), status: r['status'] ?? 'EA', department: r['department'] ?? null, payroll: Boolean(r['payroll']), classes: ((r['classes'] as Row[] | undefined) ?? []).map(item => item['identifier']).filter(Boolean), note: str(r['note']) };
      void this.load('partners', this.partners);
      void this.load('classes', this.classes);
    } else if (kind === 'schools') {
      this.v = { school_id: r['school_id'] ?? null, education_id: r['education_id'] ?? null, started_at: day(r['started_at']), ended_at: day(r['ended_at']), class: str(r['class']), grade: str(r['grade']), year: r['year'] ?? '', note: str(r['note']) };
      void this.load('schools', this.schools);
      void this.load('schooling', this.educations, { active: 1 });
    } else if (kind === 'contacts') {
      this.v = { name: str(r['name']), kinship: str(r['kinship']), email: str(r['email']), phone: str(r['phone']), cell_phone: str(r['cell_phone']) };
    } else if (kind === 'activities') {
      this.v = { name: str(r['name']), issuer: str(r['issuer']), category: r['category'] ?? null, started_at: day(r['started_at']), ended_at: day(r['ended_at']), duration: str(r['duration']), description: str(r['description']) };
    } else {
      const pendencies = ((r['pendencies'] as string[] | undefined) ?? []).map(String);
      this.pendencyOptions.set(pendencies.map(item => ({ id: item, text: item })));
      this.v = { pendencies, note: str(r['note']), sheet_id: null, class_id: null, classroom_id: null };
      if (!this.editing()) { void this.loadSheets(); void this.load('classes', this.classes); }
    }
  }

  private async load(resource: string, target: { set(rows: Row[]): void }, params: Record<string, number> = {}): Promise<void> {
    try { target.set(await this.api.all<Row>(resource, params)); } catch { target.set([]); }
  }

  /** Aulas do aprendiz, das mais recentes para as mais antigas (como o legado ordenava). */
  private async loadSheets(): Promise<void> {
    try {
      const rows = await this.api.get<Row[]>(`apprentices/${this.apprenticeId()}/attendance`, { per_page: 100 });
      this.sheets.set([...rows].reverse().map(row => ({ id: Number(row['sheet_id']), text: [day(row['date']).split('-').reverse().join('/'), row['title'] || row['subject_name'], row['class_name']].filter(Boolean).join(' · ') })));
    } catch { this.sheets.set([]); }
  }

  async classChanged(classId: PublicId | null): Promise<void> {
    this.v['class_id'] = classId;
    this.v['classroom_id'] = null;
    this.classrooms.set([]);
    if (!classId) return;
    try { this.classrooms.set(await this.api.get<Row[]>(`classes/${classId}/classrooms`)); } catch { this.classrooms.set([]); }
  }

  /** Pendência digitada (tags do select2 do legado). */
  addPendency(event?: Event): void {
    event?.preventDefault();
    const value = this.pendencyDraft.trim().replace(/;/g, ',');
    if (!value) return;
    if (!this.pendencyOptions().some(option => option.id === value)) this.pendencyOptions.update(options => [...options, { id: value, text: value }]);
    const current = (this.v['pendencies'] as string[] | null) ?? [];
    if (!current.includes(value)) this.v = { ...this.v, pendencies: [...current, value] };
    this.pendencyDraft = '';
  }

  private validate(): string {
    const v = this.v;
    switch (this.kind()) {
      case 'contracts': return !v['partner_id'] ? 'Selecione a empresa.' : !v['started_at'] ? 'Informe a data de início.' : '';
      case 'schools': return !v['school_id'] ? 'Selecione a escola.' : !v['education_id'] ? 'Selecione a escolaridade de referência.' : '';
      case 'contacts': return str(v['name']).trim() ? '' : 'Informe o nome do contato.';
      case 'activities': return !str(v['name']).trim() ? 'Informe o nome da atividade.' : !str(v['issuer']).trim() ? 'Informe onde a atividade foi realizada.' : !str(v['duration']).trim() ? 'Informe a duração.' : '';
      default: return ((v['pendencies'] as unknown[] | null) ?? []).length ? '' : 'Você deve informar ao menos uma pendência.';
    }
  }

  /** Corpo para a v2: tira vazios (na criação), converte números e datas. */
  private body(): Row {
    const body: Row = {};
    for (const [key, value] of Object.entries(this.v)) {
      if (value === '' || value === undefined) { if (this.editing()) body[key] = null; continue; }
      body[key] = key === 'year' && value !== null ? Number(value) : value;
    }
    if (this.kind() === 'occurrences') {
      if (this.editing() || this.origin() === 'sheet') { delete body['class_id']; delete body['classroom_id']; } else delete body['sheet_id'];
      if (this.editing()) delete body['sheet_id'];
    }
    return body;
  }

  async save(): Promise<void> {
    const problem = this.validate();
    this.error.set(problem);
    if (problem || this.saving()) return;
    this.saving.set(true);
    const id = this.apprenticeId();
    const r = this.record();
    const body = this.body();
    try {
      switch (this.kind()) {
        case 'contracts':
          if (r) { delete body['partner_id']; await this.api.update('contracts', String(r['id']), body); }
          else await this.api.create('contracts', { ...body, apprentice_id: Number(id) });
          break;
        case 'schools': {
          const { school_id: school, ...period } = body;
          if (r) await this.api.update(`schools/${r['school_id']}/apprentices`, id, period);
          else await this.api.create(`schools/${school}/apprentices`, { ...period, apprentice_id: Number(id) });
          break;
        }
        case 'contacts':
          if (r) await this.api.update(`apprentices/${id}/contacts`, String(r['id']), body);
          else await this.api.create(`apprentices/${id}/contacts`, body);
          break;
        case 'activities':
          if (r) await this.api.update('complementary-activities', String(r['id']), body);
          else await this.api.create('complementary-activities', { ...body, apprentice_id: Number(id) });
          break;
        default:
          if (r) await this.api.update('occurrences', String(r['id']), body);
          else await this.api.create('occurrences', { ...body, apprentice_id: Number(id) });
      }
      this.saved.emit();
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'Não foi possível salvar o registro. Revise os dados informados.'));
    } finally { this.saving.set(false); }
  }
}

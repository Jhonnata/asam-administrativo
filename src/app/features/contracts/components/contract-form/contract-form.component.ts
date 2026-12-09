import { ChangeDetectorRef, Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { RichTextComponent } from '../../../../shared/components/rich-text/rich-text.component';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CONTRACT_STATUS, DEPARTMENTS } from '../../../apprentices/components/apprentice-relation-form/apprentice-relation-form.component';
import { CrudConfig, CrudOption, CrudRow } from '../../../crud/crud.models';

type Row = Record<string, any>;

const day = (value: unknown) => (value ? String(value).slice(0, 10) : '');

/** Texto da turma no select do legado: "nome (identificador)". */
export const classText = (row: Row) => `${row['name']}${row['identifier'] ? ` (${row['identifier']})` : ''}`;

/**
 * "Cadastrar Contrato" e "Editar Contrato" do legado (painel lateral): aprendiz (só ao cadastrar, busca a partir de
 * 3 letras), empresa ("nome - (cnpj)"), turmas (ao cadastrar, todas; ao editar, as do aprendiz), período, status,
 * departamento, "Folha Asam?" (ligada ao cadastrar) e observações com editor.
 */
@Component({
  selector: 'app-contract-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, RichTextComponent],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" data-testid="crud-form" novalidate>
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert" data-testid="contract-error">{{ error() }}</div>}
        <div class="grid gap-4">
          <div class="grid gap-3 md:grid-cols-3">
            @if (!record()) {
              <div>
                <alg-select-box mode="floating-label" label="Selecionar Aprendiz *" placeholder="Procurar na base de dados" dropdown-parent="body" [filter]="true"
                                [data]="apprentices()" field-value="id" field-text="text" name="apprentice" [(ngModel)]="apprenticeId" (ngModelChange)="clear('apprentice_id')"
                                (searchTermChange)="searchApprentices($event)" data-testid="field-apprentice_id" />
                @if (errors()['apprentice_id']) {<div [class]="ui.fieldError">{{ errors()['apprentice_id'] }}</div>}
              </div>
            }
            <div [class]="record() ? 'md:col-span-2' : ''">
              <alg-select-box mode="floating-label" label="Empresa *" placeholder="Selecione..." dropdown-parent="body" [filter]="true"
                              [data]="partners()" field-value="id" field-text="text" name="partner" [(ngModel)]="partnerId" (ngModelChange)="clear('partner_id')" data-testid="field-partner_id" />
              @if (errors()['partner_id']) {<div [class]="ui.fieldError">{{ errors()['partner_id'] }}</div>}
            </div>
            <div>
              <alg-select-box mode="floating-label" label="Turma(s)" placeholder="Procurar na base de dados" dropdown-parent="body" [multiple]="true" [filter]="true"
                              [data]="classes()" field-value="id" field-text="text" name="classes" [(ngModel)]="classIds" (ngModelChange)="clear('classes')" data-testid="field-classes" />
              @if (errors()['classes']) {<div [class]="ui.fieldError">{{ errors()['classes'] }}</div>}
            </div>
          </div>
          <div class="grid items-start gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,.8fr)_minmax(0,1fr)_auto]">
            <div>
              <alg-input mode="floating-label" type="date" label="Data Início *" name="started_at" [(ngModel)]="startedAt" (ngModelChange)="clear('started_at')" data-testid="field-started_at" />
              @if (errors()['started_at']) {<div [class]="ui.fieldError">{{ errors()['started_at'] }}</div>}
            </div>
            <div>
              <alg-input mode="floating-label" type="date" label="Data Término" name="ended_at" [(ngModel)]="endedAt" (ngModelChange)="clear('ended_at')" data-testid="field-ended_at" />
              @if (errors()['ended_at']) {<div [class]="ui.fieldError">{{ errors()['ended_at'] }}</div>}
            </div>
            <div>
              <alg-select-box mode="floating-label" label="Status" placeholder="Selecione..." dropdown-parent="body" [data]="statuses" field-value="id" field-text="text"
                              name="status" [(ngModel)]="status" data-testid="field-status" />
            </div>
            <div>
              <alg-select-box mode="floating-label" label="Departamento" placeholder="Selecione..." dropdown-parent="body" [data]="departments" field-value="id" field-text="text"
                              name="department" [(ngModel)]="department" data-testid="field-department" />
            </div>
            <div class="pt-1"><alg-toggle-switch label="Folha Asam?" name="payroll" [(ngModel)]="payroll" data-testid="field-payroll" /></div>
          </div>
          <app-rich-text label="Observações:" placeholder="Observações do contrato" [value]="note" (valueChange)="note = $event" data-testid="field-note" />
        </div>
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="save">{{ saving() ? 'Salvando…' : 'Salvar' }}</button>
      </div>
    </form>
  `,
})
export class ContractFormComponent implements OnInit {
  readonly ui = ui;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private readonly changes = inject(ChangeDetectorRef);
  readonly statuses = CONTRACT_STATUS;
  readonly departments = DEPARTMENTS;

  apprenticeId: number | null = null;
  partnerId: number | null = null;
  classIds: string[] = [];
  startedAt = '';
  endedAt = '';
  status: string | null = null;
  department: string | null = null;
  payroll = true;
  note = '';
  readonly apprentices = signal<CrudOption[]>([]);
  readonly partners = signal<CrudOption[]>([]);
  readonly classes = signal<CrudOption[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});
  private timer: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    const record = this.record();
    if (record) {
      this.partnerId = record['partner_id'] ?? null;
      this.classIds = ((record['classes'] as Row[] | undefined) ?? []).map(item => String(item['identifier'])).filter(Boolean);
      this.startedAt = day(record['started_at']);
      this.endedAt = day(record['ended_at']);
      this.status = record['status'] ?? null;
      this.department = record['department'] ?? null;
      this.payroll = record['payroll'] === true;
      this.note = String(record['note'] ?? '');
    }
    void this.loadPartners();
    void this.loadClasses(record ? Number(record['apprentice_id']) : null);
  }

  private async loadPartners(): Promise<void> {
    try {
      const rows = await this.api.all<Row>('partners', {});
      this.partners.set(rows.map(row => ({ id: row['id'], text: `${row['name']} - (${row['cnpj'] ?? ''})` })));
      this.changes.markForCheck();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  /** Ao editar, o legado lista as turmas do aprendiz; ao cadastrar, todas. As já gravadas continuam na lista. */
  private async loadClasses(apprentice: number | null): Promise<void> {
    try {
      const rows = apprentice ? await this.api.get<Row[]>(`apprentices/${apprentice}/classes`) : await this.api.all<Row>('classes', {});
      const options = rows.filter(row => row['identifier']).map(row => ({ id: String(row['identifier']), text: classText(row) }));
      const known = new Set(options.map(option => option.id));
      const kept = ((this.record()?.['classes'] as Row[] | undefined) ?? []).filter(item => item['identifier'] && !known.has(String(item['identifier'])))
        .map(item => ({ id: String(item['identifier']), text: classText(item) }));
      this.classes.set([...kept, ...options]);
      this.changes.markForCheck();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  /** Como o select2 do legado: busca a partir de 3 letras, esperando parar de digitar. */
  searchApprentices(term: string): void {
    clearTimeout(this.timer);
    if (term.trim().length < 3) return;
    this.timer = setTimeout(async () => {
      try {
        const rows = await this.api.get<Row[]>('apprentices', { q: term.trim(), per_page: 20 });
        const chosen = this.apprentices().find(option => option.id === this.apprenticeId);
        const found = rows.map(row => ({ id: row['id'], text: `${row['name']}${row['email'] ? ' · ' + row['email'] : ''}` }));
        this.apprentices.set(chosen && !found.some(option => option.id === chosen.id) ? [chosen, ...found] : found);
        this.changes.markForCheck();
      } catch (error: unknown) {
        this.error.set(apiErrorMessage(error));
      }
    }, 300);
  }

  clear(key: string): void {
    if (this.errors()[key]) this.errors.update(list => { const { [key]: _, ...rest } = list; return rest; });
  }

  private problems(): Record<string, string> {
    const problems: Record<string, string> = {};
    if (!this.record() && !this.apprenticeId) problems['apprentice_id'] = 'Você deve informar um Aprendiz.';
    if (!this.partnerId) problems['partner_id'] = 'Você deve informar uma Empresa.';
    if (!this.startedAt) problems['started_at'] = 'Informe da data de Início';
    else if (this.endedAt && this.endedAt < this.startedAt) problems['ended_at'] = 'O término não pode ser anterior ao início.';
    return problems;
  }

  async save(): Promise<void> {
    const problems = this.problems();
    this.errors.set(problems);
    if (Object.keys(problems).length) return;
    const record = this.record();
    const body: Record<string, unknown> = {
      partner_id: this.partnerId, started_at: this.startedAt, ended_at: this.endedAt || null, department: this.department || null,
      payroll: this.payroll, note: this.note.replace(/<[^>]*>|&nbsp;/g, '').trim() ? this.note : null, classes: this.classIds,
    };
    if (this.status) body['status'] = this.status;
    if (!record) body['apprentice_id'] = this.apprenticeId;
    this.saving.set(true);
    this.error.set(null);
    try {
      const saved = record
        ? await this.api.update<CrudRow>('contracts', record['id'], body)
        : await this.api.create<CrudRow>('contracts', body);
      this.saved.emit(saved);
      this.close();
    } catch (error: unknown) {
      this.errors.set(fieldErrors(error));
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  close(): void { this.aside.close('custom'); }
}

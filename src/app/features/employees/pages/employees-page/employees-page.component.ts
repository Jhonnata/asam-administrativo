import { Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, EAsideCustomSize, SafeHtmlPipe, SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { initials } from '../../../../core/format';
import { v2Table } from '../../../../core/v2-table';
import { AuthStore } from '../../../auth/states/auth.store';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { GridTableComponent, IGridColumn, NGridColumn } from '../../../../shared/components/grid-table';
import { ROW_ICONS } from '../../../../shared/components/row-icons';
import { StatusFilter, StatusFilterComponent, statusParams } from '../../../../shared/components/status-filter/status-filter.component';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { EmployeeFormComponent } from '../../components/employee-form/employee-form.component';
import { Employee, Option } from '../../employee.models';
import { gridPreferencesUrl } from '../../../../core/grid-comments';
import { downloadXlsx, printPdf } from '../../../../shared/utils/table-export';
import { printEmployeeBadge } from '../../employee-badge';

/**
 * Funcionários (módulo `employees`): lista com filtros por departamento e profissão, cadastro e foto. Como o legado:
 * departamento e função trocados na própria célula, situação na chave liga/desliga, Excel/PDF de todos os registros
 * e crachá (frente e verso) por funcionário.
 */
@Component({
  selector: 'app-employees-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [FormsModule, GridTableComponent, NGridColumn, StatusFilterComponent, SelectBox, SafeHtmlPipe],
  template: `
    @if (notice()) {<div [class]="ui.notice" role="status">{{ notice() }}</div>}
    @if (error()) {<div [class]="ui.warning" role="alert">{{ error() }}</div>}
    <section [class]="ui.card">
      <div [class]="ui.toolbar">
        <app-status-filter [(value)]="status" [show-deleted]="can('delete')" />
        <div class="flex flex-wrap items-center gap-2">
          <div class="w-52"><alg-select-box label="Departamento" mode="floating-label" class="select-compact" name="department" [data]="departments()" field-value="id" field-text="name" [ngModel]="department()" (ngModelChange)="department.set($event)" [filter]="true" dropdown-parent="body" /></div>
          <div class="w-52"><alg-select-box label="Profissão" mode="floating-label" class="select-compact" name="designation" [data]="designations()" field-value="id" field-text="name" [ngModel]="designation()" (ngModelChange)="designation.set($event)" [filter]="true" dropdown-parent="body" /></div>
          <button type="button" [class]="ui.btnOutline" [disabled]="exporting()" (click)="export('xlsx')" data-testid="export-xlsx" title="Baixar em Excel com todos os registros do filtro">{{ exporting() === 'xlsx' ? 'Gerando…' : 'Excel' }}</button>
          <button type="button" [class]="ui.btnOutline" [disabled]="exporting()" (click)="export('pdf')" data-testid="export-pdf" title="Imprimir ou salvar em PDF com todos os registros do filtro">{{ exporting() === 'pdf' ? 'Gerando…' : 'PDF' }}</button>
          @if (can('create')) {
            <button type="button" [class]="ui.btnPrimary" (click)="open(null)" data-testid="new"><span [innerHTML]="icons.plus | safeHtml"></span> Novo funcionário</button>
          }
        </div>
      </div>
      <div [class]="ui.cardBodyGrid">
        <grid-table table-key="admin-employees-v1" [preferences-endpoint]="gridPreferencesUrl('admin-employees-v1')" theme="default" header-style="board" density="compact" [row-accent]="true"
                    [remote]="remote" [columns]="columns()" [per-page]="15" [show-per-page]="true" [per-page-options]="[15, 30, 60]"
                    [show-footer]="true" copyright="Copyright © 2026 ASAM" [emit-row-clicked]="false" no-data-text="Nenhum funcionário encontrado."
                    (itemChanged)="flash('Alteração salva.')" (statusChanged)="flash('Situação alterada.')">
          <nifty-grid-column column="employee"><ng-template let-row>
            <div [class]="ui.cellMedia">
              @if (row.photo_thumb_url) {<img [src]="row.photo_thumb_url" alt="" class="size-8 rounded-full object-cover shrink-0" loading="lazy" />}
              @else {<span [class]="ui.cellAvatar">{{ initials(row.name) }}</span>}
              <div [class]="ui.cellStack"><strong [title]="row.name">{{ row.name }}</strong><small>{{ row.employee_number ? 'Matrícula ' + row.employee_number : '' }}</small></div>
            </div>
          </ng-template></nifty-grid-column>
          @if (!editable()) {
            <nifty-grid-column column="department"><ng-template let-row><span [class]="ui.cellPad">{{ row.department_name || '—' }}</span></ng-template></nifty-grid-column>
            <nifty-grid-column column="designation"><ng-template let-row><span [class]="ui.cellPad">{{ row.designation_name || '—' }}</span></ng-template></nifty-grid-column>
          }
          <nifty-grid-column column="state"><ng-template let-row>
            <span [class]="ui.cellPad">
              @if (row.deleted_at) {<span [class]="tag('r')">Excluído</span>}
              @else if (row.activated) {<span [class]="tag('g')">Ativo</span>}
              @else {<span [class]="tag('n')">Inativo</span>}
            </span>
          </ng-template></nifty-grid-column>
          <nifty-grid-column column="actions"><ng-template let-row>
            <div [class]="ui.rowActions">
              @if (row.deleted_at) {
                @if (can('delete')) {<button type="button" [class]="ui.rowAction" title="Restaurar" aria-label="Restaurar" (click)="restore(row)" [innerHTML]="icons.restore | safeHtml"></button>}
              } @else {
                <button type="button" [class]="ui.rowAction" title="Crachá" aria-label="Crachá" [disabled]="printing() === row.id" (click)="badge(row)" [attr.data-testid]="'badge-' + row.id" [innerHTML]="icons.badge | safeHtml"></button>
                @if (can('update')) {<button type="button" [class]="ui.rowAction" title="Editar" aria-label="Editar" (click)="open(row)" [innerHTML]="icons.edit | safeHtml"></button>}
                @if (can('delete')) {<button type="button" [class]="ui.rowAction" title="Excluir" aria-label="Excluir" (click)="remove(row)" [innerHTML]="icons.remove | safeHtml"></button>}
              }
            </div>
          </ng-template></nifty-grid-column>
        </grid-table>
      </div>
    </section>
  `,
})
export class EmployeesPageComponent {
  readonly gridPreferencesUrl = gridPreferencesUrl;
  readonly ui = ui;
  readonly tag = tag;
  readonly icons = ROW_ICONS;
  readonly initials = initials;

  private readonly auth = inject(AuthStore);
  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly grid = viewChild(GridTableComponent);

  readonly status = signal<StatusFilter>('active');
  readonly department = signal<number | null>(null);
  readonly designation = signal<number | null>(null);
  readonly departments = signal<Option[]>([]);
  readonly designations = signal<Option[]>([]);
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly can = (action: string) => this.auth.can()('employees', action);

  private readonly remoteParams = () => ({
    ...statusParams(this.status()),
    ...(this.department() ? { department_id: this.department()! } : {}),
    ...(this.designation() ? { designation_id: this.designation()! } : {}),
  });
  readonly remote = v2Table('employees', this.remoteParams, { employee: 'name' });

  readonly exporting = signal<'xlsx' | 'pdf' | null>(null);
  readonly printing = signal<number | null>(null);
  /** Edição na célula só para quem pode alterar e fora da lista de excluídos. */
  readonly editable = computed(() => this.can('update') && this.status() !== 'deleted');

  readonly columns = computed<IGridColumn[]>(() => {
    const editable = this.editable();
    const select = (list: Option[]) => ({ type: 'select', editable: true, list, options: { valueField: 'id', labelField: 'name' } });
    return [
      { columnDef: 'employee', field: 'name', text: 'Funcionário', type: 'text', sort: true, minWidth: 280 },
      editable
        ? { columnDef: 'department_id', field: 'department_id', text: 'Departamento', minWidth: 180, ...select(this.departments()) }
        : { columnDef: 'department', field: 'department_name', text: 'Departamento', type: 'text', minWidth: 180 },
      editable
        ? { columnDef: 'designation_id', field: 'designation_id', text: 'Profissão', minWidth: 180, ...select(this.designations()) }
        : { columnDef: 'designation', field: 'designation_name', text: 'Profissão', type: 'text', minWidth: 180 },
      editable
        ? { columnDef: 'activated', field: 'activated', text: 'Ativo', type: 'switcher', editable: true, width: '110px', align: 'center' }
        : { columnDef: 'state', field: 'activated', text: 'Situação', type: 'text', width: '120px', align: 'center' },
      { columnDef: 'actions', field: 'id', text: 'Ações', type: 'text', width: '140px', resizable: false },
    ] as IGridColumn[];
  });

  constructor() {
    void this.loadOptions();
    effect(() => {
      this.status(); this.department(); this.designation();
      untracked(() => this.grid()?.reload());
    });
  }

  open(record: Employee | null): void {
    this.aside.open(EmployeeFormComponent, {
      inputs: { record, departments: this.departments(), designations: this.designations() },
      outputs: { saved: () => { this.flash(record ? 'Funcionário atualizado.' : 'Funcionário criado.'); this.grid()?.reload(); } },
      title: record ? `Editar funcionário · ${record.name}` : 'Novo funcionário',
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `employee-${record?.id ?? 'new'}`,
    });
  }

  async badge(record: Employee): Promise<void> {
    this.printing.set(record.id);
    this.error.set(null);
    try {
      await printEmployeeBadge(record);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error, 'Não foi possível gerar o crachá.'));
    } finally {
      this.printing.set(null);
    }
  }

  /** Excel/PDF com todos os registros do filtro atual (o `showExport` do legado). */
  async export(format: 'xlsx' | 'pdf'): Promise<void> {
    this.exporting.set(format);
    this.error.set(null);
    try {
      const rows = await this.api.all<Employee>('employees', this.remoteParams());
      const table = {
        name: 'funcionarios', title: 'Funcionários',
        headers: ['Funcionário', 'Matrícula', 'Departamento', 'Profissão', 'Situação'],
        rows: rows.map(row => [row.name, row.employee_number, row.department_name, row.designation_name, row.deleted_at ? 'Excluído' : row.activated ? 'Ativo' : 'Inativo']),
      };
      if (format === 'xlsx') downloadXlsx(table); else printPdf(table);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.exporting.set(null);
    }
  }

  async remove(record: Employee): Promise<void> {
    if (!await this.confirm.ask({ title: 'Excluir funcionário', message: `Excluir ${record.name}? Ele poderá ser restaurado depois.`, confirmLabel: 'Excluir', danger: true })) return;
    await this.run(() => this.api.remove('employees', record.id), 'Funcionário excluído.');
  }

  async restore(record: Employee): Promise<void> {
    await this.run(() => this.api.restore('employees', record.id), 'Funcionário restaurado.');
  }

  private async loadOptions(): Promise<void> {
    try {
      const [departments, designations] = await Promise.all([this.api.all<Option>('departments', { active: 1 }), this.api.all<Option>('designations', { active: 1 })]);
      this.departments.set(departments);
      this.designations.set(designations);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error, 'Não foi possível carregar departamentos e profissões.'));
    }
  }

  private async run(action: () => Promise<unknown>, message: string): Promise<void> {
    this.error.set(null);
    try {
      await action();
      this.flash(message);
      this.grid()?.reload();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  flash(message: string): void {
    this.notice.set(message);
    setTimeout(() => { if (this.notice() === message) this.notice.set(null); }, 4000);
  }
}

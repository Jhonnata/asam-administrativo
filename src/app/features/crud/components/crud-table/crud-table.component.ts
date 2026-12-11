import { Component, computed, effect, inject, input, output, untracked, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AsideService, EAsideCustomSize, SafeHtmlPipe, SelectBox } from '@algures/components';
import { FormsModule } from '@angular/forms';
import { downloadXlsx, printPdf } from '../../../../shared/utils/table-export';
import { gridPreferencesUrl } from '../../../../core/grid-comments';
import { shortDate } from '../../../../core/format';
import { QueryValue, v2Table } from '../../../../core/v2-table';
import { AuthStore } from '../../../auth/states/auth.store';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { GridTableComponent, IGridColumn, NGridColumn } from '../../../../shared/components/grid-table';
import { ROW_ICONS } from '../../../../shared/components/row-icons';
import { MarkdownViewerComponent } from '../../../../shared/components/markdown/markdown-viewer.component';
import { StatusFilter, StatusFilterComponent } from '../../../../shared/components/status-filter/status-filter.component';
import { Params } from '../../../../shared/services/api-resource';
import { StatusCatalogs } from '../../../../shared/services/status-catalogs';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { tag, ui } from '../../../../shared/ui/tw';
import { ASIDE_SIZES, BAR_TONES } from '../../configs/crud-table.configs';
import { badgeClass, barTitle, cellTone, cellValue, crudColumns, crudExportTable, crudParams, list, money, plain } from '../../crud-table.utils';
import { CrudColumn, CrudConfig, CrudRow, CrudRowAction, CrudRunContext, CrudTool, rowId } from '../../models/crud.models';
import { CrudTableStore } from '../../states/crud-table.store';
import { CrudFormComponent } from '../crud-form/crud-form.component';
import { CrudImportComponent } from '../crud-import/crud-import.component';

const CANCELLED = Symbol('cancelled');

/**
 * Tela de cadastro genérica: tabela da v2 com filtro de situação, busca, filtros extras, formulário lateral
 * e exclusão/restauração. Tudo sai do `CrudConfig` da rota (`data.crud`).
 * É embutida em várias telas, por isso tem a própria store.
 */
@Component({
  selector: 'app-crud-table',
  standalone: true,
  host: { class: 'block', '[class]': 'ui.gridMedia' },
  imports: [GridTableComponent, NGridColumn, StatusFilterComponent, SafeHtmlPipe, SelectBox, FormsModule, MarkdownViewerComponent, StatusBadgeComponent],
  providers: [CrudTableStore],
  templateUrl: './crud-table.component.html',
})
export class CrudTableComponent {
  readonly gridPreferencesUrl = gridPreferencesUrl;
  readonly ui = ui;
  readonly tag = tag;
  readonly icons = ROW_ICONS;
  readonly date = (value: unknown, withTime = false) => shortDate(value, withTime);
  readonly badgeClass = badgeClass;
  readonly barTitle = barTitle;
  readonly barTone = BAR_TONES;
  readonly plain = plain;
  readonly money = money;
  readonly list = list;
  readonly value = cellValue;
  readonly tone = cellTone;

  readonly auth = inject(AuthStore);
  private readonly store = inject(CrudTableStore);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);
  private readonly catalogs = inject(StatusCatalogs);
  readonly exporting = this.store.exporting;
  private readonly grid = viewChild(GridTableComponent);
  /** Descrição do cadastro. */
  readonly config = input.required<CrudConfig>();
  /** Valores dos `:parâmetros` do endereço (ex.: `:id` da empresa) quando o cadastro é de um recurso filho. */
  readonly pathParams = input<Record<string, string | number>>({});
  /** Parâmetros de filtros montados fora da tabela (ex.: o painel de filtros de Contratos); mudar recarrega a lista. */
  readonly extraParams = input<Record<string, QueryValue>>({});
  /** Avisa quem embute a tabela que algo foi criado, alterado, excluído ou restaurado. */
  readonly updated = output<void>();
  /** Endereço da listagem, com os parâmetros trocados. */
  readonly resource = computed(() => this.config().resource.replace(/:(\w+)/g, (_, key: string) => String(this.pathParams()[key] ?? '')));
  readonly status = this.store.status;
  readonly notice = this.store.notice;
  readonly error = this.store.error;
  readonly filterValues = this.store.filterValues;
  readonly filterOptions = this.store.filterOptions;

  readonly can = (action: string) => this.config().allow?.[action as 'create'] ?? this.auth.can()(this.config().module, action);
  readonly canCreate = computed(() => !this.config().readOnly && !this.config().noCreate && this.can('create'));
  /** Colunas de campo com editor rico mostram o texto, não o HTML (como o legado, que renderizava a descrição). */
  private readonly richKeys = computed(() => new Set(this.config().fields.filter(field => field.type === 'textarea' && !field.plain).map(field => field.key)));
  kindOf(column: CrudColumn): string { return column.kind ?? (this.richKeys().has(column.key) ? 'html' : 'text'); }
  /** As colunas da configuração com os status dos catálogos da API já resolvidos (opções e tipo `catalog`). */
  readonly cols = computed<CrudColumn[]>(() => this.config().columns.map(column => {
    if (!column.catalog) return column;
    const options = this.catalogs.options(column.catalog)().map(option => ({ id: option.value, text: option.text, color: option.color ?? undefined }));
    return { ...column, options, kind: column.kind ?? 'catalog' };
  }));
  readonly templated = computed(() => this.cols().filter(column => !this.inlineEditable(column) && (this.kindOf(column) !== 'text' || column.get || column.detail || column.avatar || column.badges || column.bar)));
  private readonly editable = computed(() => !this.config().readOnly && this.can('update') && this.status() !== 'deleted');
  private inlineEditable(column: CrudColumn): boolean { return Boolean(column.inline) && this.editable(); }

  readonly remote = computed(() => {
    const config = this.config();
    const sorts = Object.fromEntries(this.cols().filter(column => column.sort).map(column => [column.key, column.sort!]));
    return v2Table(this.resource(), () => this.params(), sorts, config.idKey ?? 'id');
  });

  readonly columns = computed<IGridColumn[]>(() => crudColumns(this.config(), this.cols(), this.editable()));

  constructor() {
    effect(() => {
      this.status();
      this.filterValues();
      this.extraParams();
      this.config();
      untracked(() => { this.store.clearNotice(); this.grid()?.reload(); });
    });
    effect(() => {
      const config = this.config();
      untracked(() => this.store.start(config));
    });
  }

  setStatus(status: StatusFilter): void { this.store.setStatus(status); }

  /** Chave da linha no grid (inline e seleção): a do recurso; caminho aninhado vira o `__id` do v2Table. */
  readonly primaryKey = computed(() => { const key = this.config().idKey ?? 'id'; return key.includes('.') ? '__id' : key; });
  private recordId(record: CrudRow): any { return rowId(record, this.config().idKey); }

  setFilter(param: string, value: string | number | null): void { this.store.setFilter(param, value); }

  changed(): void { this.flash('Alteração salva.'); }

  /** Recarrega a página atual da lista (ex.: depois de uma rotina que muda os registros). */
  reload(): void { this.grid()?.reload(); }

  /** Excel/PDF com todas as páginas do filtro atual (o legado exportava "all"). */
  async export(format: 'xlsx' | 'pdf'): Promise<void> {
    await this.store.export(format, this.resource(), this.params(), rows => {
      const table = crudExportTable(this.config(), this.cols(), rows, column => this.kindOf(column), (column, value) => this.catalogs.find(column.catalog!, value as never).text);
      if (format === 'xlsx') downloadXlsx(table); else printPdf(table);
    });
  }

  runAction(action: CrudRowAction, row: CrudRow): void {
    if (action.route) void this.router.navigate(action.route(row));
    else if (action.component) void this.openRowPanel(action, row);
    else if (action.run) {
      const ctx: CrudRunContext = {
        pathParams: this.pathParams(),
        post: (path, body) => this.store.post(path, body ?? {}),
        get: <T,>(path: string, params?: Record<string, QueryValue>) => this.store.get<T>(path, (params ?? {}) as Params),
        confirm: (title, message, confirmLabel, danger = false) => this.confirm.ask({ title, message, confirmLabel, danger }),
      };
      void this.run(async () => {
        const result = await action.run!(row, ctx);
        if (result === false) throw CANCELLED;
        return typeof result === 'string' ? result : undefined;
      }, action.done ?? 'Concluído.');
    }
  }

  private async openRowPanel(action: CrudRowAction, row: CrudRow): Promise<void> {
    const component = await action.component!();
    this.aside.open(component, {
      inputs: { row },
      outputs: { changed: () => this.grid()?.reload() },
      title: action.title?.(row) ?? action.label,
      target: 'custom',
      size: EAsideCustomSize[action.size ?? 'w50'],
      id: `${this.resource()}-${action.label}-${rowId(row, this.config().idKey)}`,
    });
  }

  openImport(): void {
    const importer = this.config().importer!;
    this.aside.open(CrudImportComponent, {
      inputs: { path: importer.path, hint: importer.hint },
      outputs: { imported: () => this.grid()?.reload() },
      title: importer.label, target: 'custom', size: EAsideCustomSize.w40, id: `${this.resource()}-import`,
    });
  }

  async openTool(tool: CrudTool): Promise<void> {
    if (tool.route) { void this.router.navigateByUrl(tool.route); return; }
    const component = await tool.component!();
    this.aside.open(component, {
      inputs: {}, outputs: { changed: () => this.grid()?.reload() },
      title: tool.label, target: 'custom', size: ASIDE_SIZES[tool.size ?? 'w50'], id: `${this.resource()}-tool-${tool.label}`,
    });
  }

  async open(record: CrudRow | null): Promise<void> {
    const config = this.config();
    const label = `${config.singular}`;
    const form = config.form ? await config.form() : CrudFormComponent;
    this.aside.open(form, {
      inputs: { config, record, resource: this.resource() },
      outputs: { saved: () => { this.flash(record ? 'Registro atualizado.' : 'Registro criado.'); this.grid()?.reload(); } },
      title: record ? `Editar ${label}` : config.createLabel ?? `${config.feminine ? 'Nova' : 'Novo'} ${label}`,
      target: 'custom',
      size: ASIDE_SIZES[config.asideSize ?? 'w40'],
      id: `${this.resource()}-${(record ? this.recordId(record) : null) ?? 'new'}`,
    });
  }

  async remove(record: CrudRow): Promise<void> {
    const config = this.config();
    const name = config.rowName ? config.rowName(record) : String(record['name'] ?? record['title'] ?? `#${this.recordId(record)}`);
    const restorable = !config.hardDelete;
    if (!await this.confirm.ask({ title: `Excluir ${config.singular}`, message: `Excluir "${name}"?${restorable ? ` ${config.feminine ? 'Ela poderá ser restaurada' : 'Ele poderá ser restaurado'} depois.` : ' Esta ação não pode ser desfeita.'}${config.deleteNote ? ' ' + config.deleteNote : ''}`, confirmLabel: 'Excluir', danger: true })) return;
    await this.run(() => this.store.remove(this.resource(), this.recordId(record)), 'Registro excluído.');
  }

  async restore(record: CrudRow): Promise<void> {
    await this.run(() => this.store.restore(this.resource(), this.recordId(record)), 'Registro restaurado.');
  }

  private params(): Record<string, QueryValue> {
    return crudParams(this.config(), this.pathParams(), this.status(), this.extraParams(), this.filterValues());
  }

  private async run(action: () => Promise<unknown>, message: string): Promise<void> {
    this.store.clearError();
    try {
      const result = await action();
      this.flash(typeof result === 'string' ? result : message);
      this.grid()?.reload();
    } catch (error: unknown) {
      if (error !== CANCELLED) this.store.fail(error);
    }
  }

  private flash(message: string): void {
    this.updated.emit();
    this.store.flash(message);
  }
}

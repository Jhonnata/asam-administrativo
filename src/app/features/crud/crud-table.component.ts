import { Component, computed, effect, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AsideService, EAsideCustomSize, SafeHtmlPipe, SelectBox } from '@algures/components';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../core/api-url';
import { downloadXlsx, ExportCell, printPdf } from '../../shared/utils/table-export';
import { apiErrorMessage } from '../../core/api-error';
import { gridPreferencesUrl } from '../../core/grid-comments';
import { GridDefinition, gridCatalogSources, loadGridDefinition } from '../../core/grid-definition';
import { shortDate } from '../../core/format';
import { QueryValue, v2Table } from '../../core/v2-table';
import { AuthStore } from '../auth/states/auth.store';
import { ConfirmService } from '../../shared/components/confirm-dialog/confirm.service';
import { GridTableComponent, IGridColumn, NGridColumn } from '../../shared/components/grid-table';
import { ROW_ICONS } from '../../shared/components/row-icons';
import { MarkdownViewerComponent } from '../../shared/components/markdown/markdown-viewer.component';
import { StatusFilter, StatusFilterComponent, statusParams } from '../../shared/components/status-filter/status-filter.component';
import { ApiResource, Params } from '../../shared/services/api-resource';
import { tag, ui } from '../../shared/ui/tw';
import { CrudFormComponent } from './crud-form.component';
import { CrudImportComponent } from './crud-import.component';
import { CrudColumn, CrudConfig, CrudOption, CrudRow, CrudRowAction, CrudRunContext, CrudTool, rowId } from './crud.models';

const SIZES: Record<NonNullable<CrudConfig['asideSize']>, EAsideCustomSize> = { w30: EAsideCustomSize.w30, w40: EAsideCustomSize.w40, w50: EAsideCustomSize.w50, w60: EAsideCustomSize.w60 };
const ALL = 'all';
const CANCELLED = Symbol('cancelled');

/**
 * Tela de cadastro genérica: tabela da v2 com filtro de situação, busca, filtros extras, formulário lateral
 * e exclusão/restauração. Tudo sai do `CrudConfig` da rota (`data.crud`).
 */
@Component({
  selector: 'app-crud-table',
  standalone: true,
  host: { class: 'block', '[class]': 'ui.gridMedia' },
  imports: [GridTableComponent, NGridColumn, StatusFilterComponent, SafeHtmlPipe, SelectBox, FormsModule, MarkdownViewerComponent],
  template: `
    @if (notice()) {<div [class]="ui.notice" role="status">{{ notice() }}</div>}
    @if (error()) {<div [class]="ui.warning" role="alert">{{ error() }}</div>}
    <section [class]="ui.card">
      <div [class]="ui.toolbar">
        <div class="flex flex-wrap items-center gap-2.5">
          @if (config().status !== false) {<app-status-filter [(value)]="status" [show-deleted]="can('delete') && !config().hardDelete" />}
          @for (filter of config().filters ?? []; track filter.param) {
            <alg-select-box class="min-w-44 select-compact" mode="floating-label" [label]="filter.label" [data]="filterOptions()[filter.param] ?? []" field-value="id" field-text="text" dropdown-parent="body"
                            [allow-clear]="false" [ngModel]="filterValues()[filter.param] ?? 'all'" (ngModelChange)="setFilter(filter.param, $event)" [attr.data-testid]="'filter-' + filter.param" />
          }
        </div>
        <div class="flex flex-wrap items-center gap-2">
        @for (tool of config().tools ?? []; track tool.label) {
          @if (auth.can()(tool.module ?? config().module, tool.action ?? 'view')) {
            <button type="button" [class]="ui.btnOutline" (click)="openTool(tool)" [attr.data-testid]="'tool-' + $index">{{ tool.label }}</button>
          }
        }
        @if (config().importer && can('create') && can('update')) {
          <button type="button" [class]="ui.btnOutline" (click)="openImport()" data-testid="import">{{ config().importer!.label }}</button>
        }
        @if (config().exportable !== false) {
          <div class="flex items-center gap-1.5" role="group" aria-label="Exportar">
            <button type="button" [class]="ui.btnOutline" [disabled]="exporting()" (click)="export('xlsx')" data-testid="export-xlsx" title="Baixar em Excel com todos os registros do filtro">{{ exporting() === 'xlsx' ? 'Gerando…' : 'Excel' }}</button>
            <button type="button" [class]="ui.btnOutline" [disabled]="exporting()" (click)="export('pdf')" data-testid="export-pdf" title="Imprimir ou salvar em PDF com todos os registros do filtro">{{ exporting() === 'pdf' ? 'Gerando…' : 'PDF' }}</button>
          </div>
        }
        @if (canCreate()) {
          <button type="button" [class]="ui.btnPrimary" (click)="open(null)" data-testid="new"><span [innerHTML]="icons.plus | safeHtml"></span> {{ config().createLabel ?? (config().feminine ? 'Nova ' : 'Novo ') + config().singular }}</button>
        }
        </div>
      </div>
      <div [class]="ui.cardBodyGrid">
        @if (definitionReady()) {
        <grid-table [table-key]="config().tableKey" [preferences-endpoint]="gridPreferencesUrl(config().tableKey)" [theme]="$any(definition()?.theme ?? 'default')" [header-style]="$any(definition()?.header_style ?? 'board')" [density]="$any(definition()?.density ?? 'compact')" [row-accent]="true"
                    [remote]="remote()" [primary-key]="primaryKey()" [columns]="columns()" [catalogs]="catalogs()" [per-page]="definition()?.per_page ?? 15" [show-per-page]="true" [per-page-options]="[15, 30, 60]"
                    [show-footer]="true" copyright="Copyright © 2026 ASAM" [emit-row-clicked]="false" [no-data-text]="config().noDataText ?? 'Nenhum registro de ' + config().plural.toLowerCase() + ' encontrado.'"
                    (itemChanged)="changed()">
          @for (column of templated(); track column.key) {
            <nifty-grid-column [column]="column.key"><ng-template let-row>
              @switch (kindOf(column)) {
                @case ('date') {<span [class]="ui.cellPad + ' ' + ui.cellMuted">{{ date(value(row, column)) }}</span>}
                @case ('datetime') {<span [class]="ui.cellPad + ' ' + ui.cellMuted">{{ date(value(row, column), true) }}</span>}
                @case ('bool') {<span [class]="ui.cellPad"><span [class]="tag(value(row, column) ? 'g' : 'n')">{{ value(row, column) ? 'Sim' : 'Não' }}</span></span>}
                @case ('tone') {<span [class]="ui.cellPad"><span [class]="tag(tone(row, column).tone)">{{ tone(row, column).label }}</span></span>}
                @case ('number') {<span [class]="ui.cellPad">{{ value(row, column) ?? '—' }}</span>}
                @case ('money') {<span [class]="ui.cellPad">{{ money(value(row, column)) }}</span>}
                @case ('list') {<span [class]="ui.cellPad">{{ list(value(row, column)) }}</span>}
                @case ('link') {<span [class]="ui.cellPad"><a class="text-unip hover:underline" [href]="value(row, column)" target="_blank" rel="noopener">{{ value(row, column) }}</a></span>}
                @case ('image') {<span [class]="ui.cellPad">@if (value(row, column)) {<img class="h-10 max-w-[120px] rounded border border-line object-cover" [src]="value(row, column)" alt="Miniatura" loading="lazy">} @else {—}</span>}
                @case ('markdown') {<div [class]="ui.cellPad + ' max-h-24 overflow-hidden'"><app-markdown-viewer [value]="value(row, column)" /></div>}
                @case ('html') {<span [class]="ui.cellPad + ' truncate'" [title]="plain(value(row, column))">{{ plain(value(row, column)) || '—' }}</span>}
                @default {
                  @if (column.avatar) {
                    <span class="flex min-w-0 items-center gap-2 px-2 py-1 leading-tight"><img class="size-8 shrink-0 rounded-full border border-line object-cover" [src]="column.avatar(row) || 'assets/apprentice/picture-upload.png'" alt="" loading="lazy">
                      <span class="grid min-w-0 gap-0.5"><span class="truncate font-semibold" [title]="value(row, column) ?? ''">{{ value(row, column) ?? '—' }}</span>@if (column.detail?.(row)) {<small class="truncate text-[11px] text-ink-3" [title]="column.detail!(row)">{{ column.detail!(row) }}</small>}</span></span>
                  } @else if (column.detail) {
                    <span class="grid min-w-0 gap-0.5 px-2 py-1 leading-tight"><span class="truncate font-semibold" [title]="value(row, column) ?? ''">{{ value(row, column) ?? '—' }}</span>@if (column.detail(row)) {<small class="truncate text-[11px] text-ink-3" [title]="column.detail(row)">{{ column.detail(row) }}</small>}</span>
                  } @else {<span [class]="ui.cellPad">{{ value(row, column) ?? '—' }}</span>}
                }
              }
            </ng-template></nifty-grid-column>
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
              @for (action of config().rowActions ?? []; track action.label) {
                @if (!action.hide?.(row) && can(action.action ?? 'view')) {
                  <button type="button" [class]="ui.rowAction" [title]="action.label" [attr.aria-label]="action.label" (click)="runAction(action, row)">
                    @if (action.icon && action.icon !== 'open') {<span [innerHTML]="icons[action.icon] | safeHtml"></span>} @else {<span class="text-[10.5px] font-semibold text-unip">{{ action.label }}</span>}
                  </button>
                }
              }
              @if (!config().readOnly) {
                @if (row.deleted_at) {
                  @if (can('delete')) {<button type="button" [class]="ui.rowAction" title="Restaurar" aria-label="Restaurar" (click)="restore(row)" [innerHTML]="icons.restore | safeHtml"></button>}
                } @else {
                  @if (can('update') && !config().noEdit) {<button type="button" [class]="ui.rowAction" title="Editar" aria-label="Editar" (click)="open(row)" [innerHTML]="icons.edit | safeHtml"></button>}
                  @if (can('delete')) {<button type="button" [class]="ui.rowAction" title="Excluir" aria-label="Excluir" (click)="remove(row)" [innerHTML]="icons.remove | safeHtml"></button>}
                }
              }
            </div>
          </ng-template></nifty-grid-column>
        </grid-table>
        } @else {<div class="px-3 py-6 text-center text-[12px] text-ink-3" data-testid="crud-table-loading">Carregando tabela…</div>}
      </div>
    </section>
  `,
})
export class CrudTableComponent {
  readonly gridPreferencesUrl = gridPreferencesUrl;
  readonly ui = ui;
  readonly tag = tag;
  readonly icons = ROW_ICONS;
  readonly date = (value: unknown, withTime = false) => shortDate(value, withTime);

  readonly auth = inject(AuthStore);
  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  readonly exporting = signal<'xlsx' | 'pdf' | null>(null);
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
  readonly status = signal<StatusFilter>('active');
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly filterValues = signal<Record<string, string | number>>({});
  readonly filterOptions = signal<Record<string, CrudOption[]>>({});

  readonly can = (action: string) => this.auth.can()(this.config().module, action);
  readonly canCreate = computed(() => !this.config().readOnly && !this.config().noCreate && this.can('create'));
  /** Colunas de campo com editor rico mostram o texto, não o HTML (como o legado, que renderizava a descrição). */
  private readonly richKeys = computed(() => new Set(this.config().fields.filter(field => field.type === 'textarea' && !field.plain).map(field => field.key)));
  kindOf(column: CrudColumn): string { return column.kind ?? (this.richKeys().has(column.key) ? 'html' : 'text'); }
  readonly templated = computed(() => this.config().columns.filter(column => !this.inlineEditable(column) && (this.kindOf(column) !== 'text' || column.get || column.detail || column.avatar)));
  private readonly editable = computed(() => !this.config().readOnly && this.can('update') && this.status() !== 'deleted');
  private inlineEditable(column: CrudColumn): boolean { return Boolean(column.inline) && this.editable(); }

  readonly remote = computed(() => {
    const config = this.config();
    const sorts = Object.fromEntries(config.columns.filter(column => column.sort).map(column => [column.key, column.sort!]));
    return v2Table(this.resource(), () => this.params(), sorts, config.idKey ?? 'id');
  });

  /** Definição guardada no catálogo de tabelas da API (`grid/tables`); sem ela valem as colunas da config. */
  readonly definition = signal<GridDefinition | null>(null);
  /** A tabela só é montada depois da definição: o grid não reaplica colunas que mudam durante a primeira carga. */
  readonly definitionReady = signal(false);
  readonly catalogs = computed(() => gridCatalogSources(this.definition()));

  /**
   * Aplica a definição do catálogo às colunas da config: rótulo, largura, alinhamento, ordem e colunas
   * escondidas; colunas só do catálogo com status/pessoas (`catalog`) entram depois das da config.
   */
  private withDefinition(columns: IGridColumn[], editable: boolean): IGridColumn[] {
    const definition = this.definition();
    if (!definition?.columns?.length) return columns;
    const byField = new Map(definition.columns.map(column => [column.field, column]));
    const own = new Set(columns.map(column => column.field));
    const merged = columns
      .filter(column => byField.get(column.field)?.visible !== false)
      .map(column => {
        const stored = byField.get(column.field);
        return stored ? { ...column, text: stored.label, width: stored.width ?? column.width, align: stored.align ?? column.align } : column;
      })
      .sort((a, b) => (byField.get(a.field)?.position ?? Number.MAX_SAFE_INTEGER) - (byField.get(b.field)?.position ?? Number.MAX_SAFE_INTEGER));
    for (const stored of definition.columns) {
      if (own.has(stored.field) || !stored.visible || !stored.catalog) continue;
      merged.push({ columnDef: stored.field, field: stored.field, text: stored.label, type: stored.type, width: stored.width ?? undefined, align: stored.align ?? undefined,
        editable: stored.editable && editable, options: { catalog: stored.catalog } });
    }
    return merged;
  }

  readonly columns = computed<IGridColumn[]>(() => {
    const config = this.config();
    const editable = this.editable();
    const columns: IGridColumn[] = this.withDefinition(config.columns.map((column, index) => ({
      columnDef: column.key,
      field: column.key,
      text: column.label,
      type: 'text',
      sort: Boolean(column.sort),
      sticky: index === 0 && config.columns.length > 4 ? undefined : undefined,
      width: column.width,
      minWidth: column.minWidth ?? (index === 0 ? 240 : undefined),
      align: column.align,
      ...(column.inline && editable ? inlineColumn(column) : {}),
    })), editable);
    if (config.status !== false || config.toggleActive) {
      columns.push(editable && config.toggleActive
        ? { columnDef: 'activated', field: 'activated', text: 'Ativo', type: 'switcher', editable: true, width: '110px', align: 'center' }
        : { columnDef: 'state', field: 'activated', text: 'Situação', type: 'text', width: '120px', align: 'center' });
    }
    const actions = (config.rowActions?.length ?? 0) + (config.readOnly ? 0 : 2);
    columns.push({ columnDef: 'actions', field: 'id', text: 'Ações', type: 'text', width: `${Math.max(90, 40 + actions * 34)}px`, resizable: false });
    return columns;
  });

  constructor() {
    effect(() => {
      const tableKey = this.config().tableKey;
      untracked(() => {
        this.definition.set(null);
        this.definitionReady.set(false);
        void loadGridDefinition(this.api, tableKey).then(definition => { if (this.config().tableKey === tableKey) { this.definition.set(definition); this.definitionReady.set(true); } });
      });
    });
    effect(() => {
      this.status();
      this.filterValues();
      this.extraParams();
      this.config();
      untracked(() => { this.notice.set(null); this.grid()?.reload(); });
    });
    effect(() => {
      const config = this.config();
      untracked(() => {
        this.filterValues.set({});
        this.status.set('active');
        for (const filter of config.filters ?? []) {
          const base: CrudOption[] = [{ id: ALL, text: 'Todos' }];
          if (filter.options) this.filterOptions.update(current => ({ ...current, [filter.param]: [...base, ...filter.options!] }));
          else if (filter.source) {
            const source = filter.source;
            void this.api.all<Record<string, any>>(source.resource, source.params ?? {}).then(rows => this.filterOptions.update(current => ({
              ...current,
              [filter.param]: [...base, ...rows.map(row => ({ id: row[source.value ?? 'id'], text: source.textOf ? source.textOf(row) : String(row[source.text ?? 'name'] ?? '') }))],
            }))).catch(() => undefined);
          }
        }
      });
    });
  }

  /** Chave da linha no grid (inline e seleção): a do recurso; caminho aninhado vira o `__id` do v2Table. */
  readonly primaryKey = computed(() => { const key = this.config().idKey ?? 'id'; return key.includes('.') ? '__id' : key; });
  private recordId(record: CrudRow): any { return rowId(record, this.config().idKey); }

  /** Texto de um HTML do editor (sem marcações nem entidades). */
  plain(value: unknown): string {
    if (value === null || value === undefined) return '';
    const doc = new DOMParser().parseFromString(String(value), 'text/html');
    return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
  }
  value(row: CrudRow, column: CrudColumn): any { return column.get ? column.get(row) : row[column.key]; }
  tone(row: CrudRow, column: CrudColumn): { label: string; tone: string } {
    const value = String(this.value(row, column) ?? '');
    return column.map?.[value] ?? { label: value || '—', tone: 'n' };
  }
  money(value: unknown): string { return value === null || value === undefined || value === '' ? '—' : Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
  list(value: unknown): string { return Array.isArray(value) ? value.map(item => (typeof item === 'object' && item ? (item as Record<string, unknown>)['name'] ?? '' : item)).join(', ') || '—' : String(value ?? '—'); }

  setFilter(param: string, value: string | number | null): void {
    this.filterValues.update(current => {
      const next = { ...current };
      if (value === null || value === ALL) delete next[param]; else next[param] = value;
      return next;
    });
  }

  changed(): void { this.flash('Alteração salva.'); }

  /** Recarrega a página atual da lista (ex.: depois de uma rotina que muda os registros). */
  reload(): void { this.grid()?.reload(); }

  /** Excel/PDF com todas as páginas do filtro atual (o legado exportava "all"). */
  async export(format: 'xlsx' | 'pdf'): Promise<void> {
    const config = this.config();
    this.exporting.set(format);
    this.error.set(null);
    try {
      const rows: CrudRow[] = [];
      for (let page = 1; page <= 200; page++) {
        const body = await firstValueFrom(this.http.get<{ data: CrudRow[]; meta?: { total?: number; last_page?: number } }>(apiUrl(this.resource()), { params: { ...this.params(), page, per_page: 100 } as Record<string, QueryValue> }));
        rows.push(...(body.data ?? []));
        const last = body.meta?.last_page ?? Math.ceil(Number(body.meta?.total ?? rows.length) / 100);
        if (!body.meta || page >= last || !body.data?.length) break;
      }
      const columns = config.columns;
      const withStatus = config.status !== false;
      const table = {
        name: config.plural,
        title: config.plural,
        headers: [...columns.map(column => column.label), ...(withStatus ? ['Situação'] : [])],
        rows: rows.map(row => [...columns.map(column => this.exportValue(row, column)), ...(withStatus ? [row['deleted_at'] ? 'Excluído' : row['activated'] ? 'Ativo' : 'Inativo'] : [])]),
      };
      if (format === 'xlsx') downloadXlsx(table); else printPdf(table);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.exporting.set(null);
    }
  }

  private exportValue(row: CrudRow, column: CrudColumn): ExportCell {
    const value = this.value(row, column);
    switch (this.kindOf(column)) {
      case 'html': return this.plain(value);
      case 'markdown': return String(value ?? '');
      case 'image': return value ? 'Sim' : 'Não';
      case 'date': return value ? this.date(value) : '';
      case 'datetime': return value ? this.date(value, true) : '';
      case 'bool': return Boolean(value);
      case 'tone': return this.tone(row, column).label;
      case 'number': case 'money': return value === null || value === undefined || value === '' ? '' : Number(value);
      case 'list': return this.list(value);
    }
    if (column.inline === 'select' || column.inline === 'status') return column.options?.find(option => String(option.id) === String(value))?.text ?? (value as ExportCell);
    if (column.inline === 'date') return value ? this.date(value) : '';
    return typeof value === 'object' && value !== null ? JSON.stringify(value) : (value as ExportCell);
  }

  runAction(action: CrudRowAction, row: CrudRow): void {
    if (action.route) void this.router.navigate(action.route(row));
    else if (action.component) void this.openRowPanel(action, row);
    else if (action.run) {
      const ctx: CrudRunContext = {
        pathParams: this.pathParams(),
        post: (path, body) => this.api.create(path, body ?? {}),
        get: <T,>(path: string, params?: Record<string, QueryValue>) => this.api.get<T>(path, (params ?? {}) as Params),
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
      title: tool.label, target: 'custom', size: SIZES[tool.size ?? 'w50'], id: `${this.resource()}-tool-${tool.label}`,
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
      size: SIZES[config.asideSize ?? 'w40'],
      id: `${this.resource()}-${(record ? this.recordId(record) : null) ?? 'new'}`,
    });
  }

  async remove(record: CrudRow): Promise<void> {
    const config = this.config();
    const name = config.rowName ? config.rowName(record) : String(record['name'] ?? record['title'] ?? `#${this.recordId(record)}`);
    const restorable = !config.hardDelete;
    if (!await this.confirm.ask({ title: `Excluir ${config.singular}`, message: `Excluir "${name}"?${restorable ? ` ${config.feminine ? 'Ela poderá ser restaurada' : 'Ele poderá ser restaurado'} depois.` : ' Esta ação não pode ser desfeita.'}${config.deleteNote ? ' ' + config.deleteNote : ''}`, confirmLabel: 'Excluir', danger: true })) return;
    await this.run(() => this.api.remove(this.resource(), this.recordId(record)), 'Registro excluído.');
  }

  async restore(record: CrudRow): Promise<void> {
    await this.run(() => this.api.restore(this.resource(), this.recordId(record)), 'Registro restaurado.');
  }

  private params(): Record<string, QueryValue> {
    const config = this.config();
    const fixed = Object.fromEntries(Object.entries(config.params ?? {}).map(([key, value]) => [key, typeof value === 'string' ? value.replace(/:(\w+)/g, (_, name: string) => String(this.pathParams()[name] ?? '')) : value]));
    const status = config.status === false ? {} : statusParams(this.status());
    if (config.activeParam && 'active' in status) { status[config.activeParam] = status['active']; delete status['active']; }
    return { ...status, ...fixed, ...this.extraParams(), ...this.filterValues() };
  }

  private async run(action: () => Promise<unknown>, message: string): Promise<void> {
    this.error.set(null);
    try {
      const result = await action();
      this.flash(typeof result === 'string' ? result : message);
      this.grid()?.reload();
    } catch (error: unknown) {
      if (error !== CANCELLED) this.error.set(apiErrorMessage(error));
    }
  }

  private flash(message: string): void {
    this.updated.emit();
    this.notice.set(message);
    setTimeout(() => { if (this.notice() === message) this.notice.set(null); }, 4000);
  }
}

/** Coluna editável na própria célula, com o editor do grid-table do tipo pedido. */
function inlineColumn(column: CrudColumn): Partial<IGridColumn> {
  switch (column.inline) {
    case 'status': return { type: 'status', editable: true, list: { id: column.key, name: column.label, status: (column.options ?? []).map(option => ({ guid: String(option.id), text: option.text, value: String(option.id), style: option.color ? `background:${option.color};color:#fff` : null })) }, options: { statusStorageKey: 'value' } } as Partial<IGridColumn>;
    case 'select': return { type: 'select', editable: true, list: column.options ?? [], options: { valueField: 'id', labelField: 'text' } } as Partial<IGridColumn>;
    case 'date': return { type: 'date', editable: true, options: { storageFormat: 'YYYY-MM-DD', displayFormat: 'DD/MM/YYYY' } } as Partial<IGridColumn>;
    case 'switch': return { type: 'switcher', editable: true } as Partial<IGridColumn>;
    case 'textarea': return { type: 'textbox', editable: true } as Partial<IGridColumn>;
    default: return { editable: true, options: { inline: true } } as Partial<IGridColumn>;
  }
}

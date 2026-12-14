import { shortDate } from '@core/utils/format';
import { QueryValue } from '@shared/grid/utils/v2-table';
import { IGridColumn } from '../../components/grid-table/index';
import { StatusFilter, statusParams } from '../../components/status-filter/status-filter.component';
import { ExportCell, ExportTable } from '../../utils/table-export';
import { BADGE_COLORS } from '@shared/crud/configs/crud-table.configs';
import { CrudColumn, CrudConfig, CrudRow } from '../models/crud.models';

/** Selo quadrado, sólido, nas cores da marca; vários selos formam um grupo (como um button-group). */
export function badgeClass(tone: string): string {
  return `inline-flex items-center border-0 px-1.5 py-[3px] font-[inherit] text-[10px] font-semibold leading-none ${BADGE_COLORS[tone] ?? BADGE_COLORS['n']}`;
}

/** Título da barra: cada parte e, no fim, o que ainda não aconteceu (o fundo). */
export function barTitle(parts: { value: number; label: string }[]): string {
  const rest = Math.max(0, 100 - parts.reduce((sum, part) => sum + part.value, 0));
  return [...parts.map(part => `${part.label} ${part.value.toFixed(2)}%`), `A realizar ${rest.toFixed(2)}%`].join(' · ');
}

/** Texto de um HTML do editor (sem marcações nem entidades). */
export function plain(value: unknown): string {
  if (value === null || value === undefined) return '';
  const doc = new DOMParser().parseFromString(String(value), 'text/html');
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
}

export function money(value: unknown): string {
  return value === null || value === undefined || value === '' ? '—' : Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function list(value: unknown): string {
  return Array.isArray(value) ? value.map(item => (typeof item === 'object' && item ? (item as Record<string, unknown>)['name'] ?? '' : item)).join(', ') || '—' : String(value ?? '—');
}

export function cellValue(row: CrudRow, column: CrudColumn): any {
  return column.get ? column.get(row) : row[column.key];
}

export function cellTone(row: CrudRow, column: CrudColumn): { label: string; tone: string } {
  const value = String(cellValue(row, column) ?? '');
  return column.map?.[value] ?? { label: value || '—', tone: 'n' };
}

/** Parâmetros da listagem: situação, fixos do cadastro, filtros de fora e filtros da barra. */
export function crudParams(config: CrudConfig, pathParams: Record<string, string | number>, status: StatusFilter, extra: Record<string, QueryValue>, filters: Record<string, string | number>): Record<string, QueryValue> {
  const fixed = Object.fromEntries(Object.entries(config.params ?? {}).map(([key, value]) => [key, typeof value === 'string' ? value.replace(/:(\w+)/g, (_, name: string) => String(pathParams[name] ?? '')) : value]));
  const state = config.status === false ? {} : statusParams(status);
  if (config.activeParam && 'active' in state) { state[config.activeParam] = state['active']; delete state['active']; }
  return { ...state, ...fixed, ...extra, ...filters };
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

/** Colunas do grid: as do cadastro, a situação e as ações. */
export function crudColumns(config: CrudConfig, cols: CrudColumn[], editable: boolean): IGridColumn[] {
  const columns: IGridColumn[] = cols.map((column, index) => ({
    columnDef: column.key,
    field: column.key,
    text: column.label,
    type: 'text',
    sort: Boolean(column.sort),
    sticky: undefined,
    width: column.width,
    minWidth: column.minWidth ?? (index === 0 ? 240 : undefined),
    align: column.align,
    ...(column.inline && editable ? inlineColumn(column) : {}),
  }));
  if (config.status !== false || config.toggleActive) {
    columns.push(editable && config.toggleActive
      ? { columnDef: 'activated', field: 'activated', text: 'Ativo', type: 'switcher', editable: true, width: '110px', align: 'center' }
      : { columnDef: 'state', field: 'activated', text: 'Situação', type: 'text', width: '120px', align: 'center' });
  }
  const actions = (config.rowActions?.length ?? 0) + (config.readOnly ? 0 : 2);
  columns.push({ columnDef: 'actions', field: 'id', text: 'Ações', type: 'text', width: `${Math.max(90, 40 + actions * 34)}px`, resizable: false });
  return columns;
}

function exportCell(row: CrudRow, column: CrudColumn, kind: string, catalogText: (column: CrudColumn, value: unknown) => string): ExportCell {
  const value = cellValue(row, column);
  switch (kind) {
    case 'html': return plain(value);
    case 'markdown': return String(value ?? '');
    case 'image': return value ? 'Sim' : 'Não';
    case 'date': return value ? shortDate(value) : '';
    case 'datetime': return value ? shortDate(value, true) : '';
    case 'bool': return Boolean(value);
    case 'tone': return cellTone(row, column).label;
    case 'catalog': return catalogText(column, value);
    case 'number': case 'money': return value === null || value === undefined || value === '' ? '' : Number(value);
    case 'list': return list(value);
  }
  if (column.inline === 'select' || column.inline === 'status') return column.options?.find(option => String(option.id) === String(value))?.text ?? (value as ExportCell);
  if (column.inline === 'date') return value ? shortDate(value) : '';
  return typeof value === 'object' && value !== null ? JSON.stringify(value) : (value as ExportCell);
}

/** Planilha/PDF com as mesmas colunas da tela, mais a situação. */
export function crudExportTable(config: CrudConfig, cols: CrudColumn[], rows: CrudRow[], kindOf: (column: CrudColumn) => string, catalogText: (column: CrudColumn, value: unknown) => string): ExportTable {
  const withStatus = config.status !== false;
  return {
    name: config.plural,
    title: config.plural,
    headers: [...cols.map(column => column.label), ...(withStatus ? ['Situação'] : [])],
    rows: rows.map(row => [...cols.map(column => exportCell(row, column, kindOf(column), catalogText)), ...(withStatus ? [row['deleted_at'] ? 'Excluído' : row['activated'] ? 'Ativo' : 'Inativo'] : [])]),
  };
}

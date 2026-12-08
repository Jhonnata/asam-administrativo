import { GridRemoteConfig, IGridColumn, IGridRow } from '../shared/components/grid-table';
import { camelKeys } from './case';
import { COMMENT_COLUMN } from './grid-comments';
import { QueryValue, v2Table } from './v2-table';

/**
 * Listagem da v2 para as telas herdadas do admin antigo: mesma paginação de `v2Table`,
 * mas as linhas chegam em camelCase (`startedAt`, `courseName`...). `sortFields`: campo da coluna → `sort` da API.
 */
export function remoteTable(
  endpoint: string,
  params: Record<string, QueryValue> | (() => Record<string, QueryValue>) = {},
  sortFields: Record<string, string> = { name: 'name' },
): GridRemoteConfig<IGridRow> {
  const config = v2Table(endpoint, params, sortFields);
  return {
    ...config,
    response: {
      map: body => {
        const page = body as { data?: unknown[]; meta?: { total?: number } };
        return { items: camelKeys<IGridRow[]>(page.data ?? []), totalItems: Number(page.meta?.total ?? 0) };
      },
    },
  };
}

const CLASS_STATUS: Record<string, { label: string; tone: string }> = {
  inProgress: { label: 'Em andamento', tone: 'g' },
  opened: { label: 'Aberta', tone: 'b' },
  waiting: { label: 'Aguardando', tone: 'a' },
  finished: { label: 'Finalizada', tone: 'n' },
};

export function classStatus(status: unknown): { label: string; tone: string } {
  return CLASS_STATUS[String(status)] ?? { label: String(status ?? '—'), tone: 'n' };
}

export const CLASS_COLUMNS: IGridColumn[] = [
  COMMENT_COLUMN,
  { columnDef: 'class', field: 'name', text: 'Turma', type: 'text', sort: true, sticky: true, minWidth: 320 },
  { columnDef: 'status', field: 'status', text: 'Situação', type: 'text', width: '150px', maxWidth: 170, align: 'center' },
];

/** Tabelas de turmas: tema padrão e compactas, mesmo que haja preferência salva. */
export const CLASS_TABLE_SETTINGS = { theme: 'default', density: 'compact' } as const;

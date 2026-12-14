import { GridRemoteConfig, IGridColumn, IGridRow } from '@shared/components/grid-table';
import { camelKeys } from '@core/utils/case';
import { COMMENT_COLUMN } from '../services/grid-comments';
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


export const CLASS_COLUMNS: IGridColumn[] = [
  COMMENT_COLUMN,
  { columnDef: 'class', field: 'name', text: 'Turma', type: 'text', sort: true, sticky: true, minWidth: 320 },
  { columnDef: 'identifier', field: 'identifier', text: 'Identificador', type: 'text', width: '140px', align: 'center' },
  { columnDef: 'course', field: 'courseName', text: 'Curso', type: 'text', minWidth: 280 },
  { columnDef: 'actions', field: 'id', text: 'Ações', type: 'text', width: '90px', align: 'center', resizable: false },
];

/** Tabelas de turmas: tema padrão e compactas, mesmo que haja preferência salva. */
export const CLASS_TABLE_SETTINGS = { theme: 'default', density: 'compact' } as const;

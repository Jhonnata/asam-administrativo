import { GridRemoteConfig, IGridRow } from '@shared/components/grid-table';
import { apiUrl } from '@core/services/api-url';

export type QueryValue = string | number | boolean;

/**
 * Listagem paginada da API v2 no grid-table: `page`, `per_page`, `q`, `sort`/`direction`
 * e a resposta `{data, meta: {total}}`. Os filtros fixos vão em `params` (uma função relê a cada carga).
 */
export function v2Table<T extends IGridRow = IGridRow>(
  endpoint: string,
  params: Record<string, QueryValue> | (() => Record<string, QueryValue>) = {},
  sortFields: Record<string, string> = {},
  idField = 'id',
): GridRemoteConfig<T> {
  const path = idField.split('.');
  const nested = path.length > 1;
  return {
    endpoint: apiUrl(endpoint),
    idField: nested ? '__id' : idField,
    updateMethod: 'patch',
    queryBuilder: query => {
      const extra = typeof params === 'function' ? params() : params;
      const sort = query.sort ? sortFields[query.sort.field] ?? null : null;
      const built: Record<string, QueryValue> = { page: query.page, per_page: Math.min(query.pageSize, 100) };
      if (query.filter?.trim()) built['q'] = query.filter.trim().slice(0, 100);
      if (sort) { built['sort'] = sort; built['direction'] = query.sort!.direction; }
      for (const [key, value] of Object.entries(extra)) if (value !== '' && value !== null && value !== undefined) built[key] = value;
      return built;
    },
    response: {
      map: body => {
        const page = body as { data?: T[]; meta?: { total?: number } };
        const items = (page.data ?? []).map(item => (nested ? { ...item, __id: path.reduce<any>((value, key) => value?.[key], item) } : item));
        return { items, totalItems: Number(page.meta?.total ?? items.length) };
      },
    },
  };
}

/** Desembrulha `{data}` das respostas da v2. */
export function unwrap<T>(body: { data: T }): T {
  return body.data;
}

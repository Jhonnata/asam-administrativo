import { apiUrl } from './api-url';
import { ApiResource } from '../shared/services/api-resource';
import { GridCatalogSource } from '../shared/components/grid-table';

/** Coluna no catálogo de tabelas da API (`GET grid/tables/{key}`). */
export interface GridDefinitionColumn {
  field: string;
  label: string;
  type: string;
  width: string | null;
  align: 'left' | 'center' | 'right' | null;
  sort: string | null;
  editable: boolean;
  visible: boolean;
  position: number;
  catalog: string | null;
}

/** De onde o grid lê (e, nos status guardados, grava) um catálogo. */
export interface GridDefinitionCatalog {
  kind: 'stored' | 'people' | 'endpoint';
  endpoint: string;
  write_endpoint: string | null;
  value_field: string | null;
  text_field: string | null;
}

/** Definição de uma tabela do admin guardada na API: endpoint, tema, colunas e catálogos. */
export interface GridDefinition {
  key: string;
  title: string;
  module: string;
  theme: string;
  density: string;
  header_style: string;
  per_page: number;
  remote: { endpoint: string | null; id_field: string; update_method: string };
  sub_table: { key: string; endpoint: string | null; param: string } | null;
  comments: boolean;
  activities: boolean;
  activated: boolean;
  columns: GridDefinitionColumn[];
  catalogs: Record<string, GridDefinitionCatalog>;
}

/** Chave da tabela no catálogo: a do grid sem a versão das preferências (`admin-x-v2` → `admin-x`). */
export function gridCatalogKey(tableKey: string): string {
  return tableKey.replace(/-v\d+$/, '');
}

const cache = new Map<string, Promise<GridDefinition | null>>();

/**
 * Definição da tabela, uma vez por sessão. Tabela fora do catálogo (ou sem acesso) devolve `null`,
 * e a tela segue com as colunas da própria config.
 */
export function loadGridDefinition(api: ApiResource, tableKey: string): Promise<GridDefinition | null> {
  const key = gridCatalogKey(tableKey);
  let pending = cache.get(key);
  if (!pending) {
    pending = api.get<GridDefinition>(`grid/tables/${key}`).catch(() => null);
    cache.set(key, pending);
  }
  return pending;
}

/** Os catálogos da definição no formato do `[catalogs]` do grid-table (resposta `{data}` da v2). */
export function gridCatalogSources(definition: GridDefinition | null): Record<string, GridCatalogSource> {
  return Object.fromEntries(Object.entries(definition?.catalogs ?? {}).map(([key, catalog]) => [key, {
    endpoint: apiUrl(catalog.endpoint),
    ...(catalog.write_endpoint ? { writeEndpoint: apiUrl(catalog.write_endpoint), writeMethod: 'patch' as const } : {}),
    ...(catalog.value_field ? { idField: catalog.value_field } : {}),
    cacheKey: `grid-catalog:${key}`,
    mapResponse: (response: unknown) => (response as { data?: unknown })?.data ?? response,
  }]));
}

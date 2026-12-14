import { inject } from '@angular/core';
import { GridRowDetailsConfig, IGridColumn } from '@shared/components/grid-table';
import { AuthStore } from '@core/services/auth.store';
import { apiUrl } from '@core/services/api-url';

/**
 * Comentários e atividades das linhas ficam na v2 (`grid/comments` e `grid/activities`), no contrato do
 * grid-table: a tabela envia `tableKey`, `rowId` e `parentRowId`. Quem vê o módulo da tabela vê as anotações;
 * as atividades trazem também o histórico do registro na auditoria. As tabelas aceitas estão na API
 * (`admin-apprentices`, `admin-classes`, `admin-selection-processes`).
 */
export const GRID_COMMENTS_ENDPOINT = 'grid/comments';
export const GRID_ACTIVITIES_ENDPOINT = 'grid/activities';

/** Primeira coluna das tabelas: o balão de comentários de cada linha. */
export const COMMENT_COLUMN: IGridColumn = { columnDef: 'comments', field: 'comments', text: 'Comentários', type: 'comment', sticky: true, width: '40px' };

/** Comentários da tabela, com o nome de quem está logado como autor. Chamar em contexto de injeção (campo do componente). */
export function gridComments(storageKey: string): GridRowDetailsConfig {
  const auth = inject(AuthStore);
  return {
    storageKey,
    author: () => auth.userName() ?? 'Usuário',
    comments: { endpoint: apiUrl(GRID_COMMENTS_ENDPOINT) },
    activities: { endpoint: apiUrl(GRID_ACTIVITIES_ENDPOINT) },
    localStorage: false,
  };
}

/** Onde a tabela guarda a sua estrutura (colunas, ordenação, densidade...) para o usuário logado. */
export function gridPreferencesUrl(tableKey: string): string {
  return apiUrl(`me/grid-preferences/${tableKey}`);
}

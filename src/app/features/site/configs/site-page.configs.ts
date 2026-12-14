import { IGridColumn } from '@shared/components/grid-table';
import { actionsColumn, activeColumn, column } from '@shared/records/records.utils';

export const SITE_PAGE_TABLE_KEY = 'admin-site-pages-v1';

export function sitePageColumns(editable: boolean): IGridColumn[] {
  return [
    column('title', 'Título', { sort: true, minWidth: 280 }),
    column('slug', 'Endereço', { sort: true, minWidth: 220 }),
    column('created_at', 'Criado em', { sort: true, width: '130px' }),
    activeColumn(editable),
    actionsColumn(2),
  ];
}

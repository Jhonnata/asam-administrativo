import { IGridColumn } from '@shared/components/grid-table';
import { actionsColumn, activeColumn, column } from '@shared/records/records.utils';

export const SITE_MENU_ITEM_TABLE_KEY = 'admin-site-menu-v1';

export function siteMenuItemColumns(editable: boolean): IGridColumn[] {
  return [
    column('order', 'Ordem', { width: '90px', align: 'center' }),
    column('title', 'Item', { minWidth: 240 }),
    column('router_link', 'Link', { minWidth: 240 }),
    column('parent', 'Item pai', { width: '110px', align: 'center' }),
    activeColumn(editable),
    actionsColumn(2),
  ];
}

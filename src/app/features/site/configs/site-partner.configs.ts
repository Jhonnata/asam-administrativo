import { IGridColumn } from '@shared/components/grid-table';
import { actionsColumn, activeColumn, column } from '@shared/records/records.utils';

export const SITE_PARTNER_TABLE_KEY = 'admin-site-partners-v1';

export function sitePartnerColumns(editable: boolean): IGridColumn[] {
  return [
    column('name', 'Parceiro', { minWidth: 260 }),
    column('emphasis', 'Destaque', { width: '110px', align: 'center' }),
    column('description', 'Descrição', { minWidth: 320 }),
    activeColumn(editable),
    actionsColumn(2),
  ];
}

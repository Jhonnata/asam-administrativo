import { IGridColumn } from '@shared/components/grid-table';
import { actionsColumn, activeColumn, column, inlineText } from '@shared/records/records.utils';

export const ACTIVITY_TABLE_KEY = 'admin-subjects-v2';

export function activityColumns(editable: boolean): IGridColumn[] {
  return [
    column('name', 'Nome', { sort: true, minWidth: 280, ...(editable ? inlineText : {}) }),
    column('description', 'Descrição', { minWidth: 360 }),
    column('created_at', 'Criado em', { sort: true, width: '130px' }),
    activeColumn(editable),
    actionsColumn(2),
  ];
}

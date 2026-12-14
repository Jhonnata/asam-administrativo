import { IGridColumn } from '@shared/components/grid-table';
import { actionsColumn, activeColumn, column, inlineText } from '@shared/records/records.utils';

export const LESSON_TABLE_KEY = 'admin-lessons-v2';

export function lessonColumns(editable: boolean): IGridColumn[] {
  return [
    column('name', 'Nome', { sort: true, minWidth: 280, ...(editable ? inlineText : {}) }),
    column('description', 'Descrição', { sort: true, minWidth: 360 }),
    column('created_at', 'Data Criação', { sort: true, width: '160px' }),
    column('updated_at', 'Atualizado em', { sort: true, width: '160px' }),
    column('updated_by', 'Alterado por', { width: '170px' }),
    activeColumn(editable),
    actionsColumn(2),
  ];
}

import { IGridColumn } from '@shared/components/grid-table';
import { actionsColumn, activeColumn, column, inlineText } from '@shared/records/records.utils';

export const CLASSIFICATION_TABLE_KEY = 'admin-classifications-v2';

export function classificationColumns(editable: boolean): IGridColumn[] {
  return [
    column('name', 'Classificação', { sort: true, minWidth: 240, ...(editable ? inlineText : {}) }),
    column('abbreviation', 'Código', { sort: true, width: '120px', ...(editable ? inlineText : {}) }),
    column('description', 'Descrição', { minWidth: 320, ...(editable ? inlineText : {}) }),
    column('created_at', 'Criado em', { sort: true, width: '130px' }),
    activeColumn(editable),
    actionsColumn(2),
  ];
}

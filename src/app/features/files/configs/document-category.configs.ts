import { IGridColumn } from '@shared/components/grid-table';
import { actionsColumn, activeColumn, column } from '@shared/records/records.utils';

export const DOCUMENT_CATEGORY_TABLE_KEY = 'admin-document-categories-v1';

export function documentCategoryColumns(editable: boolean): IGridColumn[] {
  return [
    column('name', 'Categoria', { sort: true, minWidth: 260 }),
    column('visible_to_apprentice', 'Aprendiz vê', { width: '130px', align: 'center' }),
    column('visible_to_partner', 'Empresa vê', { width: '130px', align: 'center' }),
    activeColumn(editable),
    actionsColumn(2),
  ];
}

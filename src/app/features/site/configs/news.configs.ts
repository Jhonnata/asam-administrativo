import { IGridColumn } from '@shared/components/grid-table';
import { actionsColumn, activeColumn, column } from '@shared/records/records.utils';

export const NEWS_TABLE_KEY = 'admin-site-news-v1';

export const IMAGE_POSITIONS = [{ id: 'top', text: 'Topo' }, { id: 'cover', text: 'Capa' }, { id: 'left', text: 'Esquerda' }, { id: 'right', text: 'Direita' }, { id: 'flat', text: 'Plana' }];

export function newsColumns(editable: boolean): IGridColumn[] {
  return [
    column('title', 'Notícia', { sort: true, minWidth: 340 }),
    column('slug', 'Endereço', { minWidth: 200 }),
    column('created_by', 'Autor', { width: '160px' }),
    column('created_at', 'Criado em', { sort: true, width: '130px' }),
    activeColumn(editable),
    actionsColumn(2),
  ];
}

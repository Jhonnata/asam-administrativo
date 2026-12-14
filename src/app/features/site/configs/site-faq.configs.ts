import { IGridColumn } from '@shared/components/grid-table';
import { actionsColumn, activeColumn, column } from '@shared/records/records.utils';

export const SITE_FAQ_TABLE_KEY = 'admin-site-faqs-v1';

export const HOME_OPTIONS = [{ id: 'all', text: 'Todos' }, { id: 1, text: 'Na página inicial' }, { id: 0, text: 'Só na página de dúvidas' }];

export function siteFaqColumns(editable: boolean): IGridColumn[] {
  return [
    column('order', 'Ordem', { width: '90px', align: 'center' }),
    column('category', 'Categoria', { width: '150px' }),
    column('question', 'Pergunta', { minWidth: 360 }),
    column('show_home', 'Na página inicial', { width: '150px', align: 'center' }),
    activeColumn(editable),
    actionsColumn(2),
  ];
}

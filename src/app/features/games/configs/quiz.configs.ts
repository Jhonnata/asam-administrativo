import { IGridColumn } from '@shared/components/grid-table';
import { actionsColumn, activeColumn, column } from '@shared/records/records.utils';

export const QUIZ_TABLE_KEY = 'admin-quizzes-v1';

export function quizColumns(editable: boolean): IGridColumn[] {
  return [
    column('name', 'Quiz', { sort: true, minWidth: 300 }),
    column('score', 'Pontos', { width: '100px', align: 'center' }),
    column('timeout', 'Tempo', { width: '110px' }),
    column('published', 'Situação', { width: '130px', align: 'center' }),
    column('created_at', 'Criado em', { sort: true, width: '130px' }),
    activeColumn(editable),
    actionsColumn(4),
  ];
}

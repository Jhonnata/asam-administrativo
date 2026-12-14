import { IGridColumn } from '@shared/components/grid-table';
import { actionsColumn, activeColumn, column } from '@shared/records/records.utils';

export const CANVAS_TABLE_KEY = 'admin-canvas-v1';

export function canvasColumns(editable: boolean): IGridColumn[] {
  return [
    column('name', 'Canvas', { sort: true, minWidth: 300 }),
    column('score', 'Pontos', { width: '100px', align: 'center' }),
    column('published', 'Situação', { width: '130px', align: 'center' }),
    column('created_at', 'Criado em', { sort: true, width: '130px' }),
    activeColumn(editable),
    actionsColumn(3),
  ];
}

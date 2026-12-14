import { IGridColumn } from '@shared/components/grid-table';
import { actionsColumn, activeColumn, column } from '@shared/records/records.utils';

export const GENERAL_ASSESSMENT_TABLE_KEY = 'admin-assessments-v1';

export function generalAssessmentColumns(editable: boolean): IGridColumn[] {
  return [
    column('name', 'Avaliação', { sort: true, minWidth: 280 }),
    column('multiple_choice', 'Múltipla escolha', { width: '150px', align: 'center' }),
    column('published', 'Publicada', { width: '120px', align: 'center' }),
    column('grade', 'Nota', { width: '90px', align: 'center' }),
    column('created_at', 'Criado em', { sort: true, width: '130px' }),
    activeColumn(editable),
    actionsColumn(2),
  ];
}

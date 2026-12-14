import { IGridColumn } from '@shared/components/grid-table';
import { actionsColumn, column } from '@shared/records/records.utils';

export const OCCURRENCE_TABLE_KEY = 'admin-occurrences-v1';

export function occurrenceColumns(): IGridColumn[] {
  return [
    column('created_at', 'Registrada em', { sort: true, width: '160px' }),
    column('apprentice_name', 'Aprendiz', { minWidth: 240 }),
    column('class_name', 'Turma', { minWidth: 200 }),
    column('subject_name', 'Disciplina', { width: '170px' }),
    column('pendencies', 'Pendências', { minWidth: 240 }),
    column('note', 'Observação', { minWidth: 240 }),
    actionsColumn(2),
  ];
}

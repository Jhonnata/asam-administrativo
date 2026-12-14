import { IGridColumn } from '@shared/components/grid-table';
import { actionsColumn, column } from '@shared/records/records.utils';

export const WORKFLOW_TABLE_KEY = 'admin-workflows-v1';

export const WORKFLOW_STATUS: Record<string, { label: string; tone: string }> = { draft: { label: 'Rascunho', tone: 'n' }, active: { label: 'Ativo', tone: 'g' }, inactive: { label: 'Inativo', tone: 'a' } };
export const WORKFLOW_STATUS_OPTIONS = Object.entries(WORKFLOW_STATUS).map(([id, { label }]) => ({ id, text: label }));

export function workflowColumns(): IGridColumn[] {
  return [
    column('name', 'Fluxo', { sort: true, minWidth: 260 }),
    column('status', 'Situação', { width: '130px' }),
    column('nodes', 'Etapas', { width: '100px', align: 'center' }),
    column('tracked_apprentices', 'Aprendizes', { width: '120px', align: 'center' }),
    column('updated_at', 'Atualizado em', { width: '160px' }),
    actionsColumn(3),
  ];
}

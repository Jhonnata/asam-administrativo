import { IGridColumn } from '@shared/components/grid-table';
import { actionsColumn, column } from '@shared/records/records.utils';

export const FORM_LIST_TABLE_KEY = 'admin-forms-v1';

export const FORM_STATUS: Record<string, { label: string; tone: string }> = { draft: { label: 'Rascunho', tone: 'n' }, published: { label: 'Publicado', tone: 'g' }, archived: { label: 'Arquivado', tone: 'a' } };
export const FORM_STATUS_OPTIONS = [{ id: 'all', text: 'Todos' }, ...Object.entries(FORM_STATUS).map(([id, { label }]) => ({ id, text: label }))];

export function formListColumns(): IGridColumn[] {
  return [
    column('name', 'Formulário', { minWidth: 280 }),
    column('status', 'Situação', { width: '130px' }),
    column('version', 'Versão', { width: '90px', align: 'center' }),
    column('requires_approval', 'Exige aprovação', { width: '150px', align: 'center' }),
    column('updated_at', 'Atualizado em', { width: '160px' }),
    actionsColumn(6),
  ];
}

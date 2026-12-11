import { CrudConfig } from '../models/crud.models';

/** Relatórios: lista e cadastro dos dados básicos; a execução fica em /relatorios/:id. */
export const REPORTS: CrudConfig = {
  resource: 'reports', module: 'reports', tableKey: 'admin-reports-v1', singular: 'relatório', plural: 'Relatórios', toggleActive: true, activeParam: 'activated', noCreate: true,
  columns: [
    { key: 'name', label: 'Relatório', minWidth: 260 },
    { key: 'description', label: 'Descrição', minWidth: 360 },
    { key: 'updated_at', label: 'Atualizado em', kind: 'datetime', width: '160px' },
  ],
  fields: [
    { key: 'name', label: 'Nome', required: true, maxlength: 100 },
    { key: 'description', label: 'Descrição', type: 'textarea', nullable: true },
    { key: 'activated', label: 'Ativo', type: 'switch', default: true },
  ],
  rowActions: [{ label: 'Gerar planilha', icon: 'open', route: row => ['/relatorios', row['id']] }],
};

import { IGridColumn } from '../../../shared/components/grid-table';
import { Option, UserFormState } from '../models/users.models';

export const USER_TABLE_KEY = 'admin-users-v1';

/** Coluna da tabela → campo de ordenação na API. */
export const USER_SORT_FIELDS: Record<string, string> = { name: 'name', email: 'email' };

export const USER_TYPES: Record<string, string> = { employee: 'Equipe', partner: 'Empresa', dev: 'Desenvolvimento' };

/** Ações do perfil nas telas antigas. */
export const LEGACY_FLAGS: Option[] = [
  { id: 'read', text: 'Ler' },
  { id: 'write', text: 'Cadastrar' },
  { id: 'update', text: 'Alterar' },
  { id: 'delete', text: 'Excluir' },
  { id: 'approve', text: 'Aprovar' },
];

export const EMPTY_USER_FORM: UserFormState = { profiles: [], employees: [], partners: [], saving: false, error: null, errors: {} };

/** Como o legado: nome editável na célula e situação na chave liga/desliga (a própria conta a API recusa). */
export function userColumns(editable: boolean): IGridColumn[] {
  return [
    { columnDef: 'name', field: 'name', text: 'Usuário', type: 'text', sort: true, minWidth: 240, ...(editable ? { editable: true, options: { inline: true } } : {}) },
    { columnDef: 'email', field: 'email', text: 'E-mail', type: 'text', sort: true, minWidth: 240 },
    { columnDef: 'employee', field: 'employee_id', text: 'Funcionário', type: 'text', minWidth: 200 },
    { columnDef: 'profile', field: 'legacy_profiles', text: 'Perfil', type: 'text', width: '140px' },
    { columnDef: 'type', field: 'type', text: 'Tipo', type: 'text', width: '140px' },
    editable
      ? { columnDef: 'activated', field: 'activated', text: 'Ativo', type: 'switcher', editable: true, width: '110px', align: 'center' }
      : { columnDef: 'state', field: 'activated', text: 'Situação', type: 'text', width: '120px', align: 'center' },
    { columnDef: 'actions', field: 'id', text: 'Ações', type: 'text', width: '140px', resizable: false },
  ] as IGridColumn[];
}

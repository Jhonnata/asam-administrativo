import { downloadXlsx, printPdf } from '../../shared/utils/table-export';
import { ApiUser } from '../auth/models/auth.models';
import { USER_TYPES } from './configs/users.configs';
import { ExportFormat } from './models/users.models';

/** Excel ou PDF da lista de usuários, com as mesmas colunas da tela. */
export function exportUsers(format: ExportFormat, users: ApiUser[], employeeNames: Record<string, string>): void {
  const table = {
    name: 'usuarios', title: 'Usuários',
    headers: ['Usuário', 'E-mail', 'Funcionário', 'Perfil', 'Tipo', 'Situação'],
    rows: users.map(user => [
      user.name,
      user.email,
      user.employee_id ? employeeNames[user.employee_id] ?? '' : '',
      (user.legacy_profiles ?? []).map(profile => profile.name ?? profile.key).join(', '),
      USER_TYPES[user.type] ?? user.type,
      user.deleted_at ? 'Excluído' : user.activated ? 'Ativo' : 'Inativo',
    ]),
  };
  if (format === 'xlsx') downloadXlsx(table); else printPdf(table);
}

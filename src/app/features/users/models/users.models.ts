import { PublicId } from '../../../core/public-id';
import { StatusFilter } from '../../../shared/components/status-filter/status-filter.component';

export interface Option { id: string | number; text: string }

/** O que o usuário logado pode fazer na tela. */
export interface UsersPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
  /** Atalho para a tela de permissões (módulo `access-control`). */
  access: boolean;
}

/** Campos do formulário, como a pessoa preencheu. */
export interface UserFormValue {
  name: string;
  email: string;
  password: string;
  partnerId: PublicId | null;
  profile: string | null;
  flags: string[];
  employeeId: PublicId | null;
  activated: boolean;
}

/** Estado do formulário aberto: opções dos selects e andamento do salvamento. */
export interface UserFormState {
  profiles: Option[];
  employees: Option[];
  partners: Option[];
  saving: boolean;
  error: string | null;
  /** Erro da API por campo. */
  errors: Record<string, string>;
}

export type ExportFormat = 'xlsx' | 'pdf';

export interface UsersState {
  status: StatusFilter;
  notice: string | null;
  error: string | null;
  exporting: ExportFormat | null;
  /** Nome dos funcionários vinculados (a v2 devolve só o id). */
  employeeNames: Record<string, string>;
  form: UserFormState;
  /** Sobe a cada alteração, para a tabela recarregar. */
  version: number;
}

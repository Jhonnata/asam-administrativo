import { StatusFilter } from '../../../shared/components/status-filter/status-filter.component';

/** Registro dos cadastros auxiliares (departamentos, profissões, escolaridades, modalidades). */
export interface LookupRecord {
  id: number;
  name: string;
  activated: boolean;
  created_at: string | null;
  deleted_at: string | null;
  /** Modalidades e perfis. */
  description?: string | null;
  uuid?: string | null;
  /** Só perfis: usuários com o perfil. */
  users_count?: number;
}

/** Configuração de cada cadastro, vinda do `data` da rota. */
export interface LookupConfig {
  resource: string;
  singular: string;
  plural: string;
  /** Modalidade tem descrição e código (P, H, EAD). */
  modality?: boolean;
  /** Perfil legado (ADM, COO...): código fixo depois de criado, descrição e número de usuários. */
  profile?: boolean;
  /** Módulo das permissões; `settings` quando omitido. */
  module?: string;
}

/** O que o usuário logado pode fazer no cadastro aberto. */
export interface LookupPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

/** Campos do formulário, como a pessoa preencheu. */
export interface LookupFormValue {
  name: string;
  uuid: string;
  description: string;
  activated: boolean;
}

/** Andamento do salvamento do formulário aberto. */
export interface LookupFormState {
  saving: boolean;
  error: string | null;
  /** Erro da API por campo. */
  errors: Record<string, string>;
}

export type ExportFormat = 'xlsx' | 'pdf';

export interface LookupState {
  config: LookupConfig;
  status: StatusFilter;
  notice: string | null;
  error: string | null;
  exporting: ExportFormat | null;
  form: LookupFormState;
  /** Sobe a cada alteração, para a tabela recarregar. */
  version: number;
}

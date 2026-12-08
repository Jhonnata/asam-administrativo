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

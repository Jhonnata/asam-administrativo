import { PublicId } from '../../../core/public-id';
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LegacyProfile {
  key: string;
  name: string | null;
}

/** Usuário da API v2 (`auth/me`, `users`). */
export interface ApiUser {
  id: number;
  name: string | null;
  email: string;
  type: 'employee' | 'partner' | 'dev';
  employee_id: PublicId | null;
  partner_id: PublicId | null;
  activated: boolean;
  deleted_at: string | null;
  legacy_profiles?: LegacyProfile[];
}

/** Resposta de `auth/login` e `auth/refresh`. */
export interface AuthSession {
  token_type: 'Bearer';
  access_token: string;
  expires_in: number;
  refresh_token: string;
  refresh_expires_in: number;
  user: ApiUser;
}

/** Sessão guardada: o par de tokens, quando o acesso vence e o usuário. */
export interface StoredSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  user: ApiUser;
}

/** Item do menu vindo de `me/navigation`. */
export interface ApiNavItem {
  id: number;
  title: string | null;
  icon: string | null;
  link: string | null;
  module: string | null;
  actions: string[];
  items: ApiNavItem[];
}

/** Módulo → ações permitidas. */
export type PermissionMap = Record<string, string[]>;

export interface AuthState {
  session: StoredSession | null;
  navigation: ApiNavItem[];
  permissions: PermissionMap;
  accessLoaded: boolean;
  loading: boolean;
  error: string | null;
}

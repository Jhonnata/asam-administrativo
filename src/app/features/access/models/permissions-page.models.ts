import { PublicId } from '../../../core/public-id';
import { ApiUser, PermissionMap } from '../../auth/models/auth.models';
import { AccessAction, AccessModule } from './access.models';

export interface Change { user_id: PublicId; modules: PermissionMap; added: PermissionMap; removed: PermissionMap }

export type ModuleFilter = 'all' | 'on' | 'off';

export interface PermissionsState {
  search: string;
  users: ApiUser[];
  loadingUsers: boolean;
  selected: ApiUser | null;
  modules: AccessModule[];
  actions: AccessAction[];
  /** Permissões gravadas do usuário aberto. */
  original: PermissionMap;
  /** Permissões como estão na tela. */
  current: PermissionMap;
  loadingMatrix: boolean;
  saving: boolean;
  filter: ModuleFilter;
}

export interface PermissionToggle { module: AccessModule; action: string; checked: boolean }

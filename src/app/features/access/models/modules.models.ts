import { AccessAction, AccessModule } from './access.models';

export interface ModulesState {
  modules: AccessModule[];
  actions: AccessAction[];
  loading: boolean;
}

export interface ModuleFormValue {
  key: string;
  name: string;
  description: string;
  sortOrder: number;
  active: boolean;
  actions: string[];
}

export interface ActionFormValue {
  key: string;
  name: string;
  description: string;
}

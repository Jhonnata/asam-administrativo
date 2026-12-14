import { InjectionToken } from '@angular/core';
import { Routes } from '@angular/router';

export type ModuleSource = 'local' | 'remote';

export interface RegisteredModule {
  id: string;
  paths: readonly string[];
  scopes?: readonly string[];
  source: ModuleSource;
  loadRoutes: () => Promise<Routes>;
  remoteName?: string;
  exposedModule?: string;
}

export interface RemoteModuleLoader {
  loadRemoteModule(remoteName: string, exposedModule: string): Promise<unknown>;
}

export const MODULE_REGISTRY = new InjectionToken<readonly RegisteredModule[]>('MODULE_REGISTRY');
export const REMOTE_MODULE_LOADER = new InjectionToken<RemoteModuleLoader>('REMOTE_MODULE_LOADER');
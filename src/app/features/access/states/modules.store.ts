import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { ApiResource } from '../../../shared/services/api-resource';
import { withFeedback } from '../../../shared/states/with-feedback';
import { withForm } from '../../../shared/states/with-form';
import { AuthStore } from '../../auth/states/auth.store';
import { AccessAction, AccessModule } from '../models/access.models';
import { ActionFormValue, ModuleFormValue, ModulesState } from '../models/modules.models';

/** Catálogo de módulos e ações. */
export const ModulesStore = signalStore(
  withState<ModulesState>({ modules: [], actions: [], loading: true }),
  withFeedback(),
  withForm(),
  withComputed((state, auth = inject(AuthStore)) => ({
    inactive: computed(() => state.modules().filter(module => !module.is_active).length),
    canCreate: computed(() => auth.can()('access-control', 'create')),
    canUpdate: computed(() => auth.can()('access-control', 'update')),
  })),
  withMethods((store, api = inject(ApiResource), auth = inject(AuthStore)) => {
    const load = async (): Promise<void> => {
      patchState(store, { loading: true });
      try {
        const [modules, actions] = await Promise.all([api.get<AccessModule[]>('modules'), api.get<AccessAction[]>('actions')]);
        patchState(store, { modules, actions });
      } catch (error: unknown) {
        store.fail(error);
      } finally {
        patchState(store, { loading: false });
      }
    };
    return {
      load,

      async saveModule(record: AccessModule | null, value: ModuleFormValue): Promise<boolean> {
        const body = {
          name: value.name.trim(), description: value.description.trim() || null, sort_order: Number(value.sortOrder) || 0,
          actions: Array.from(new Set(['view', ...value.actions])),
        };
        const ok = await store.submit(() => record
          ? api.update<AccessModule>('modules', record.key, { ...body, is_active: value.active })
          : api.create<AccessModule>('modules', { ...body, key: value.key.trim() }));
        if (ok) {
          store.flash(record ? 'Módulo atualizado.' : 'Módulo criado; você recebeu as permissões dele.');
          void load();
          void auth.loadAccess(true);
        }
        return ok;
      },

      async createAction(value: ActionFormValue): Promise<boolean> {
        const ok = await store.submit(() => api.create<AccessAction>('actions', { key: value.key.trim(), name: value.name.trim(), description: value.description.trim() || null }));
        if (ok) {
          store.flash('Ação criada.');
          void load();
        }
        return ok;
      },
    };
  }),
);

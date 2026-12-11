import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { withFeedback } from '../../../shared/states/with-feedback';
import { ApiUser, PermissionMap } from '../../auth/models/auth.models';
import { AuthStore } from '../../auth/states/auth.store';
import { AccessAction, AccessModule } from '../models/access.models';
import { Change, ModuleFilter, PermissionsState, PermissionToggle } from '../models/permissions-page.models';

const count = (map: PermissionMap) => Object.values(map).reduce((total, actions) => total + actions.length, 0);

const INITIAL: PermissionsState = {
  search: '', users: [], loadingUsers: false, selected: null, modules: [], actions: [],
  original: {}, current: {}, loadingMatrix: false, saving: false, filter: 'all',
};

/** Matriz de permissões de um usuário: busca de usuários, catálogo, edição e gravação. */
export const PermissionsStore = signalStore(
  withState<PermissionsState>(INITIAL),
  withFeedback(),
  withComputed((state, auth = inject(AuthStore)) => {
    const hasView = (key: string) => (state.current()[key] ?? []).includes('view');
    const canUpdate = computed(() => auth.can()('access-control', 'update'));
    const isSelf = computed(() => state.selected()?.id === auth.user()?.id);
    const enabledModules = computed(() => state.modules().filter(module => hasView(module.key)).length);
    return {
      canUpdate,
      isSelf,
      enabledModules,
      /** Só se muda o que o próprio usuário tem, e nunca nas próprias permissões. */
      editable: computed(() => {
        const can = auth.can();
        const allowed = canUpdate() && !isSelf();
        return (module: string, action: string): boolean => allowed && can(module, action);
      }),
      total: computed(() => count(state.current())),
      coverage: computed(() => state.modules().length ? Math.round(enabledModules() * 100 / state.modules().length) : 0),
      summaryTitle: computed(() => {
        const enabled = enabledModules();
        if (!enabled) return 'Sem acesso a nenhum módulo';
        if (enabled === state.modules().length) return 'Acesso a todos os módulos';
        return `Usa ${enabled} ${enabled === 1 ? 'módulo' : 'módulos'} do sistema`;
      }),
      visibleModules: computed(() => {
        const filter = state.filter();
        return state.modules().filter(module => filter === 'all' || (filter === 'on') === hasView(module.key));
      }),
      /** Quantos pares módulo/ação mudaram em relação ao salvo. */
      pending: computed(() => {
        const before = state.original();
        const after = state.current();
        let changes = 0;
        for (const module of new Set([...Object.keys(before), ...Object.keys(after)])) {
          const a = new Set(before[module] ?? []);
          const b = new Set(after[module] ?? []);
          for (const action of a) if (!b.has(action)) changes++;
          for (const action of b) if (!a.has(action)) changes++;
        }
        return changes;
      }),
    };
  }),
  withMethods((store, api = inject(ApiResource)) => {
    let searchTimer: ReturnType<typeof setTimeout> | null = null;

    const loadUsers = async (): Promise<void> => {
      const term = store.search().trim();
      patchState(store, { loadingUsers: true });
      try {
        patchState(store, { users: await api.get<ApiUser[]>('users', { per_page: 50, active: 1, ...(term ? { q: term.slice(0, 100) } : {}) }) });
      } catch (error: unknown) {
        store.fail(error);
      } finally {
        patchState(store, { loadingUsers: false });
      }
    };

    return {
      loadUsers,

      setSearch(term: string): void {
        patchState(store, { search: term });
        if (searchTimer) clearTimeout(searchTimer);
        searchTimer = setTimeout(() => void loadUsers(), 250);
      },

      setFilter: (filter: ModuleFilter): void => patchState(store, { filter }),

      async loadCatalog(): Promise<void> {
        try {
          const [modules, actions] = await Promise.all([
            api.get<AccessModule[]>('modules', { active: 1 }),
            api.get<AccessAction[]>('actions'),
          ]);
          const used = new Set(modules.flatMap(module => module.actions));
          patchState(store, { modules, actions: actions.filter(action => used.has(action.key)) });
        } catch (error: unknown) {
          store.fail(error, 'Não foi possível carregar os módulos.');
        }
      },

      async openUser(id: PublicId): Promise<void> {
        if (String(store.selected()?.id ?? '') === String(id)) return;
        patchState(store, { loadingMatrix: true });
        store.clearFeedback();
        try {
          const [user, permissions] = await Promise.all([
            api.get<ApiUser>(`users/${id}`),
            api.get<{ user_id: PublicId; modules: PermissionMap }>(`users/${id}/permissions`),
          ]);
          patchState(store, { selected: user, original: permissions.modules, current: structuredClone(permissions.modules) });
        } catch (error: unknown) {
          store.fail(error);
        } finally {
          patchState(store, { loadingMatrix: false });
        }
      },

      /** Todo módulo com alguma ação precisa de "view" (marcada sozinha); tirar "view" tira tudo. */
      toggle({ module, action, checked }: PermissionToggle): void {
        patchState(store, ({ current }) => {
          let actions = new Set(current[module.key] ?? []);
          if (checked) {
            actions.add(action);
            actions.add('view');
          } else if (action === 'view') {
            actions = new Set();
          } else {
            actions.delete(action);
          }
          const next = { ...current };
          if (actions.size) next[module.key] = module.actions.filter(key => actions.has(key));
          else delete next[module.key];
          return { current: next };
        });
      },

      discard: (): void => patchState(store, { current: structuredClone(store.original()) }),

      async save(): Promise<void> {
        const user = store.selected();
        if (!user) return;
        patchState(store, { saving: true, error: null });
        try {
          const result = await api.put<Change>(`users/${user.id}/permissions`, { permissions: store.current() });
          patchState(store, {
            original: result.modules,
            current: structuredClone(result.modules),
            notice: `Permissões salvas: ${count(result.added)} concedida(s), ${count(result.removed)} removida(s).`,
          });
        } catch (error: unknown) {
          store.fail(error);
        } finally {
          patchState(store, { saving: false });
        }
      },
    };
  }),
);

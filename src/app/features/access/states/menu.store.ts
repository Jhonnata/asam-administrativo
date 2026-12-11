import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { screenForItem } from '../../../shared/layouts/admin/navigation';
import { ApiResource } from '../../../shared/services/api-resource';
import { withFeedback } from '../../../shared/states/with-feedback';
import { withForm } from '../../../shared/states/with-form';
import { AuthStore } from '../../auth/states/auth.store';
import { MENU_ROOT } from '../configs/access.configs';
import { AccessModule, NavigationItem } from '../models/access.models';
import { GroupOption } from '../models/menu-item-form.models';
import { MenuItemFormValue, MenuPermissions, MenuState, TreeRow } from '../models/menu-page.models';

function treeRow(item: NavigationItem, depth: number, items: NavigationItem[]): TreeRow {
  const screen = item.link ? screenForItem(item.id, item.link) : undefined;
  return {
    item, depth,
    isGroup: !item.link,
    children: items.filter(other => other.parent_id === item.id).length,
    route: screen?.route ?? null,
    screenTitle: screen?.title ?? null,
  };
}

/** A árvore achatada na ordem do menu; com busca, mostra o que casa e os grupos acima. */
function menuRows(items: NavigationItem[], search: string): TreeRow[] {
  const byParent = new Map<number, NavigationItem[]>();
  items.forEach(item => byParent.set(item.parent_id ?? 0, [...(byParent.get(item.parent_id ?? 0) ?? []), item]));
  const term = search.trim().toLowerCase();
  const matches = (item: NavigationItem): boolean =>
    !term || `${item.title} ${item.link ?? ''} ${item.module_name ?? ''}`.toLowerCase().includes(term)
    || (byParent.get(item.id) ?? []).some(matches);
  const rows: TreeRow[] = [];
  const walk = (parent: number, depth: number) => (byParent.get(parent) ?? []).filter(matches).forEach(item => {
    rows.push(treeRow(item, depth, items));
    walk(item.id, depth + 1);
  });
  walk(0, 0);
  return rows;
}

/** Editor do menu: itens da tabela `nav`, busca, formulário, exclusão e restauração. */
export const MenuStore = signalStore(
  withState<MenuState>({ items: [], modules: [], deleted: false, term: '', loading: true }),
  withFeedback(),
  withForm(),
  withComputed((state, auth = inject(AuthStore)) => {
    const rows = computed(() => state.deleted()
      ? state.items().map(item => treeRow(item, 0, state.items()))
      : menuRows(state.items(), state.term()));
    return {
      rows,
      withoutModule: computed(() => rows().filter(row => !row.isGroup && !row.item.module_key).length),
      permissions: computed<MenuPermissions>(() => ({
        create: auth.can()('access-control', 'create'),
        update: auth.can()('access-control', 'update'),
        delete: auth.can()('access-control', 'delete'),
      })),
    };
  }),
  withMethods((store, api = inject(ApiResource), auth = inject(AuthStore)) => {
    const load = async (): Promise<void> => {
      patchState(store, { loading: true, error: null });
      try {
        const [items, modules] = await Promise.all([
          api.get<NavigationItem[]>('navigation-items', store.deleted() ? { deleted: 1 } : {}),
          store.modules().length ? Promise.resolve(store.modules()) : api.get<AccessModule[]>('modules'),
        ]);
        patchState(store, { items, modules });
      } catch (error: unknown) {
        store.fail(error);
      } finally {
        patchState(store, { loading: false });
      }
    };

    /** O menu lateral depende destes itens, então é relido depois de cada alteração. */
    const refresh = async (): Promise<void> => {
      await load();
      void auth.loadAccess(true);
    };

    return {
      load,
      setTerm: (term: string): void => patchState(store, { term }),

      show(deleted: boolean): void {
        patchState(store, { deleted });
        void load();
      },

      /** Grupos possíveis para o item: todos menos ele e os que estão dentro dele. */
      groupOptions(record: NavigationItem | null): GroupOption[] {
        const items = store.items();
        const byId = new Map(items.map(item => [item.id, item]));
        const path = (item: NavigationItem): string => {
          const names = [item.title];
          for (let parent = item.parent_id, guard = 0; parent && guard < 20; guard++) {
            const next = byId.get(parent);
            if (!next) break;
            names.unshift(next.title);
            parent = next.parent_id;
          }
          return names.join(' › ');
        };
        const inside = (item: NavigationItem): boolean => {
          for (let current: NavigationItem | undefined = item, guard = 0; current && guard < 20; guard++) {
            if (current.id === record?.id) return true;
            current = current.parent_id ? byId.get(current.parent_id) : undefined;
          }
          return false;
        };
        return items
          .filter(item => !item.link && !inside(item))
          .map(item => ({ id: item.id, label: path(item) }))
          .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
      },

      async save(record: NavigationItem | null, value: MenuItemFormValue): Promise<boolean> {
        const link = value.link.trim();
        const body = {
          title: value.title.trim(),
          parent_id: value.parentId && value.parentId !== MENU_ROOT ? value.parentId : null,
          link: link || null,
          module: link ? value.module || null : null,
          icon: value.icon.trim() || null,
          tags: value.tags.trim() || null,
          order: value.order === null || `${value.order}` === '' ? null : Number(value.order),
          activated: value.activated,
        };
        const ok = await store.submit(() => record
          ? api.update<NavigationItem>('navigation-items', record.id, body)
          : api.create<NavigationItem>('navigation-items', body));
        if (ok) {
          store.flash(record ? 'Item atualizado.' : 'Item criado.');
          void refresh();
        }
        return ok;
      },

      /** Grupo com itens não pode ser excluído. */
      refuseGroup(title: string): void {
        patchState(store, { error: `O grupo "${title}" tem itens. Mova ou exclua os itens antes.` });
      },

      async remove(row: TreeRow): Promise<void> {
        if (await store.run(() => api.remove('navigation-items', row.item.id), 'Item excluído.')) await refresh();
      },

      async restore(item: NavigationItem): Promise<void> {
        if (await store.run(() => api.restore('navigation-items', item.id), 'Item restaurado.')) await refresh();
      },
    };
  }),
);

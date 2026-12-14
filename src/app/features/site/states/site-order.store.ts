import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '@core/models/api-error';
import { PublicId } from '@core/utils/public-id';
import { ApiResource } from '@shared/services/api-resource';
import { OrderItem, OrderResource, SiteOrderState } from '../models/site.models';

const TITLE_FIELD: Record<OrderResource, string> = { sliders: 'name', faqs: 'question', testimonials: 'name', menu: 'title', 'icon-blocks': 'title' };

type Raw = Record<string, unknown> & { id: PublicId; activated?: boolean; children?: Raw[] };

function toItem(raw: Raw, field: string): OrderItem {
  return { id: raw.id, title: String(raw[field] ?? '—'), activated: raw.activated !== false, children: (raw.children ?? []).map(child => toItem(child, field)) };
}

/** A árvore do menu no formato da API: cada item com os filhos na ordem. */
const tree = (items: OrderItem[]): object[] => items.map(item => ({ id: item.id, ...(item.children.length ? { children: tree(item.children) } : {}) }));

/** "Ordenar" do site: carrega a lista na ordem atual e grava a nova. */
export const SiteOrderStore = signalStore(
  withState<SiteOrderState>({ resource: null, items: [], loading: true, saving: false, error: null }),
  withMethods((store, api = inject(ApiResource)) => ({
    async load(resource: OrderResource): Promise<void> {
      patchState(store, { resource, loading: true, error: null });
      try {
        const list = resource === 'menu'
          ? await api.get<Raw[]>('site/menu/tree')
          : await api.get<Raw[]>(`site/${resource}`, { per_page: 200, sort: 'order' });
        patchState(store, { items: list.map(raw => toItem(raw, TITLE_FIELD[resource])), loading: false });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error), loading: false });
      }
    },

    /** Move dentro do mesmo grupo; `parent` nulo é o primeiro nível. */
    move(parent: PublicId | null, from: number, to: number): void {
      if (from === to) return;
      const reorder = (list: OrderItem[]): OrderItem[] => {
        const next = [...list];
        next.splice(to, 0, ...next.splice(from, 1));
        return next;
      };
      const walk = (list: OrderItem[]): OrderItem[] => list.map(item => item.id === parent ? { ...item, children: reorder(item.children) } : { ...item, children: walk(item.children) });
      patchState(store, state => ({ items: parent === null ? reorder(state.items) : walk(state.items) }));
    },

    async save(): Promise<boolean> {
      const resource = store.resource();
      if (!resource) return false;
      patchState(store, { saving: true, error: null });
      try {
        await api.put(`site/${resource}/order`, resource === 'menu' ? { items: tree(store.items()) } : { ids: store.items().map(item => item.id) });
        patchState(store, { saving: false });
        return true;
      } catch (error: unknown) {
        patchState(store, { saving: false, error: apiErrorMessage(error) });
        return false;
      }
    },
  })),
);

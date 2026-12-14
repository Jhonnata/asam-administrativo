import { HttpClient } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '@core/models/api-error';
import { apiUrl } from '@core/services/api-url';
import { AuditState, Line, Page } from '../models/audit-page.models';

/** Eventos da auditoria com os filtros e a página atuais. */
export const AuditStore = signalStore(
  withState<AuditState>({ events: [], total: 0, page: 1, perPage: 50, params: {}, loading: false, error: null }),
  withComputed(state => ({
    lastPage: computed(() => Math.max(1, Math.ceil(state.total() / state.perPage()))),
    /** Uma linha por campo alterado. */
    lines: computed<Line[]>(() => state.events().flatMap(event => {
      const fields = event.fields.length ? event.fields : [null];
      return fields.map((field, index) => ({ event, field, first: index === 0, span: fields.length }));
    })),
  })),
  withMethods((store, http = inject(HttpClient)) => {
    const load = async (): Promise<void> => {
      patchState(store, { loading: true, error: null });
      try {
        const body = await firstValueFrom(http.get<Page>(apiUrl('audit'), { params: { ...store.params(), page: store.page(), per_page: store.perPage() } }));
        patchState(store, { events: body.data ?? [], total: Number(body.meta?.total ?? body.data?.length ?? 0) });
      } catch (error: unknown) {
        patchState(store, { events: [], total: 0, error: apiErrorMessage(error) });
      } finally {
        patchState(store, { loading: false });
      }
    };
    return {
      /** Aplica filtros e volta para a primeira página. */
      filter(params: Record<string, string>): void {
        patchState(store, { params, page: 1 });
        void load();
      },
      go(page: number): void {
        patchState(store, { page });
        void load();
      },
      setPerPage(value: number): void {
        patchState(store, { perPage: Number(value) || 50, page: 1 });
        void load();
      },
    };
  }),
);

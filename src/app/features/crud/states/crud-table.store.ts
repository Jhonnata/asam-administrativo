import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../core/api-error';
import { apiUrl } from '../../../core/api-url';
import { QueryValue } from '../../../core/v2-table';
import { StatusFilter } from '../../../shared/components/status-filter/status-filter.component';
import { ApiResource } from '../../../shared/services/api-resource';
import { StatusCatalogs } from '../../../shared/services/status-catalogs';
import { ALL_OPTION } from '../configs/crud-table.configs';
import { CrudTableState } from '../models/crud-table.models';
import { CrudConfig, CrudOption, CrudRow } from '../models/crud.models';

/** Filtros, avisos e leituras de uma tabela de cadastro. Uma instância por tabela na tela. */
export const CrudTableStore = signalStore(
  withState<CrudTableState>({ status: 'active', notice: null, error: null, filterValues: {}, filterOptions: {}, exporting: null }),
  withMethods((store, api = inject(ApiResource), http = inject(HttpClient), catalogs = inject(StatusCatalogs)) => {
    const setOptions = (param: string, options: CrudOption[]) => patchState(store, state => ({ filterOptions: { ...state.filterOptions, [param]: [{ id: ALL_OPTION, text: 'Todos' }, ...options] } }));

    return {
      setStatus: (status: StatusFilter): void => patchState(store, { status }),
      clearNotice: (): void => patchState(store, { notice: null }),
      clearError: (): void => patchState(store, { error: null }),
      fail: (error: unknown): void => patchState(store, { error: apiErrorMessage(error) }),

      flash(message: string): void {
        patchState(store, { notice: message });
        setTimeout(() => { if (store.notice() === message) patchState(store, { notice: null }); }, 4000);
      },

      setFilter(param: string, value: string | number | null): void {
        const filterValues = { ...store.filterValues() };
        if (value === null || value === ALL_OPTION) delete filterValues[param]; else filterValues[param] = value;
        patchState(store, { filterValues });
      },

      /** Outro cadastro: volta aos filtros iniciais e carrega as opções deles. */
      start(config: CrudConfig): void {
        patchState(store, { filterValues: {}, status: 'active' });
        for (const filter of config.filters ?? []) {
          if (filter.catalog) void catalogs.load(filter.catalog).then(options => setOptions(filter.param, options.map(option => ({ id: option.value, text: option.text }))));
          else if (filter.options) setOptions(filter.param, filter.options);
          else if (filter.source) {
            const source = filter.source;
            void api.all<Record<string, any>>(source.resource, source.params ?? {})
              .then(rows => setOptions(filter.param, rows.map(row => ({ id: row[source.value ?? 'id'], text: source.textOf ? source.textOf(row) : String(row[source.text ?? 'name'] ?? '') }))))
              .catch(() => undefined);
          }
        }
      },

      /** Todas as páginas do filtro atual (o legado exportava "all"); `write` monta o arquivo. */
      async export(format: 'xlsx' | 'pdf', resource: string, params: Record<string, QueryValue>, write: (rows: CrudRow[]) => void): Promise<void> {
        patchState(store, { exporting: format, error: null });
        try {
          const rows: CrudRow[] = [];
          for (let page = 1; page <= 200; page++) {
            const body = await firstValueFrom(http.get<{ data: CrudRow[]; meta?: { total?: number; last_page?: number } }>(apiUrl(resource), { params: { ...params, page, per_page: 100 } as Record<string, QueryValue> }));
            rows.push(...(body.data ?? []));
            const last = body.meta?.last_page ?? Math.ceil(Number(body.meta?.total ?? rows.length) / 100);
            if (!body.meta || page >= last || !body.data?.length) break;
          }
          write(rows);
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
        } finally {
          patchState(store, { exporting: null });
        }
      },

      remove: (resource: string, id: string | number) => api.remove(resource, id),
      restore: (resource: string, id: string | number) => api.restore(resource, id),
      /** Chamadas das ações de linha declaradas na configuração. */
      post: (path: string, body: object) => api.create(path, body as Parameters<ApiResource['create']>[1]),
      get: <T>(path: string, params: Parameters<ApiResource['get']>[1]) => api.get<T>(path, params),
    };
  }),
);

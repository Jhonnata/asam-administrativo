import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStoreFeature, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '@core/services/api-url';
import { StatusFilter } from '@shared/components/status-filter/status-filter.component';
import { QueryValue } from '@shared/grid/utils/v2-table';
import { ApiResource } from '@shared/services/api-resource';
import { withFeedback } from '@shared/states/with-feedback';
import { downloadXlsx, ExportTable, printPdf } from '@shared/utils/table-export';
import { ExportFormat, RecordsState } from './records.models';

/** Lista de cadastro: situação, aviso/erro, exclusão, restauração e exportação. Os campos são de cada módulo. */
export function withRecords() {
  return signalStoreFeature(
    withFeedback(),
    withState<RecordsState>({ status: 'active', exporting: null }),
    withMethods((store, api = inject(ApiResource), http = inject(HttpClient)) => ({
      setStatus(status: StatusFilter): void {
        patchState(store, { status, notice: null });
      },

      remove: (resource: string, id: number | string): Promise<boolean> => store.run(() => api.remove(resource, id), 'Registro excluído.'),

      restore: (resource: string, id: number | string): Promise<boolean> => store.run(() => api.restore(resource, id), 'Registro restaurado.'),

      /** Todas as páginas do filtro atual (o legado exportava "all"). */
      async export<T>(format: ExportFormat, resource: string, params: Record<string, QueryValue>, table: (rows: T[]) => ExportTable): Promise<void> {
        patchState(store, { exporting: format, error: null });
        try {
          const rows: T[] = [];
          for (let page = 1; page <= 200; page++) {
            const body = await firstValueFrom(http.get<{ data: T[]; meta?: { total?: number; last_page?: number } }>(apiUrl(resource), { params: { ...params, page, per_page: 100 } }));
            rows.push(...(body.data ?? []));
            const last = body.meta?.last_page ?? Math.ceil(Number(body.meta?.total ?? rows.length) / 100);
            if (!body.meta || page >= last || !body.data?.length) break;
          }
          const file = table(rows);
          if (format === 'xlsx') downloadXlsx(file); else printPdf(file);
        } catch (error: unknown) {
          store.fail(error);
        } finally {
          patchState(store, { exporting: null });
        }
      },
    })),
  );
}

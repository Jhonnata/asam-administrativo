import { HttpClient } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../core/api-error';
import { apiUrl } from '../../../core/api-url';
import { ApiResource } from '../../../shared/services/api-resource';
import { AuthStore } from '../../auth/states/auth.store';
import { FilterChange, ReportColumn, ReportState, Widget } from '../models/report-runner.models';

/** Um relatório aberto: definição, filtros preenchidos, colunas marcadas e download. */
export const ReportStore = signalStore(
  withState<ReportState>({ id: null, report: null, values: {}, selected: [], busy: false, error: null }),
  withComputed((state, auth = inject(AuthStore)) => ({
    columns: computed(() => (state.report()?.['columns'] ?? []) as ReportColumn[]),
    widgets: computed(() => (state.report()?.['filters'] ?? []) as Widget[]),
    canExport: computed(() => auth.can()('reports', 'export')),
  })),
  withMethods((store, api = inject(ApiResource), http = inject(HttpClient)) => ({
    async load(id: string): Promise<void> {
      patchState(store, { id });
      try {
        const report = await api.get<Record<string, any>>(`reports/${id}`);
        patchState(store, { report, selected: ((report['columns'] ?? []) as ReportColumn[]).map(column => column.key) });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      }
    },

    setValue({ field, value }: FilterChange): void {
      patchState(store, ({ values }) => ({ values: { ...values, [field]: value === null || value === undefined ? '' : String(value) } }));
    },

    toggleColumn(key: string): void {
      patchState(store, ({ selected }) => ({ selected: selected.includes(key) ? selected.filter(item => item !== key) : [...selected, key] }));
    },

    async download(): Promise<void> {
      patchState(store, { busy: true, error: null });
      try {
        const filters = Object.fromEntries(Object.entries(store.values()).filter(([, value]) => value !== ''));
        const body = { fields: store.selected().length === store.columns().length ? null : store.selected(), filters };
        const file = await firstValueFrom(http.post(apiUrl(`reports/${store.id()}/export`), body, { responseType: 'blob' }));
        const link = document.createElement('a');
        link.href = URL.createObjectURL(file);
        link.download = `${String(store.report()?.['name'] ?? 'relatorio')}.xlsx`;
        link.click();
        URL.revokeObjectURL(link.href);
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      } finally {
        patchState(store, { busy: false });
      }
    },
  })),
);

import { HttpClient } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../core/api-error';
import { apiUrl } from '../../../core/api-url';
import { QueryValue } from '../../../core/v2-table';
import { ApiResource } from '../../../shared/services/api-resource';
import { AuthStore } from '../../auth/states/auth.store';
import { CONTRACT_FILTERS_KEY, EMPTY_CONTRACT_FILTERS } from '../configs/contracts.configs';
import { classText, periodPreset } from '../contracts.utils';
import { ContractFilters, ContractsState, FilterPatch, PeriodPreset } from '../models/contracts-page.models';

function readFilters(): ContractFilters {
  try {
    return { ...EMPTY_CONTRACT_FILTERS, ...JSON.parse(sessionStorage.getItem(CONTRACT_FILTERS_KEY) ?? '{}') };
  } catch {
    return { ...EMPTY_CONTRACT_FILTERS };
  }
}

/** Tela de contratos: abas, filtros guardados na sessão e rotinas de atualização. */
export const ContractsStore = signalStore(
  withState<ContractsState>(() => ({ tab: 'general', filters: readFilters(), filtersOpen: false, classes: null, running: null, notice: null, error: null, version: 0 })),
  withComputed((state, auth = inject(AuthStore)) => ({
    canUpdate: computed(() => auth.can()('contracts', 'update')),
    canImport: computed(() => auth.can()('contracts', 'create') && auth.can()('contracts', 'update')),
    canUpdateClasses: computed(() => auth.can()('classes', 'update')),
    activeCount: computed(() => {
      const filters = state.filters();
      return [filters.classMode !== 'all', Boolean(filters.class), filters.periodField !== 'both', Boolean(filters.periodFrom), Boolean(filters.periodTo), Boolean(filters.status), Boolean(filters.payroll)]
        .filter(Boolean).length;
    }),
    periodIncomplete: computed(() => Boolean(state.filters().periodFrom) !== Boolean(state.filters().periodTo)),
    /** Parâmetros da v2; o intervalo só vale com as duas datas, e o tipo de período só com o intervalo. */
    params: computed<Record<string, QueryValue>>(() => {
      const filters = state.filters();
      const params: Record<string, QueryValue> = {};
      if (filters.class) {
        params['class'] = filters.class;
        params['class_mode'] = filters.classMode;
      }
      if (filters.periodFrom && filters.periodTo) {
        const [from, to] = [filters.periodFrom, filters.periodTo].sort();
        Object.assign(params, { period_from: from, period_to: to, period_field: filters.periodField });
      }
      if (filters.status) params['status'] = filters.status;
      if (filters.payroll) params['payroll'] = filters.payroll;
      return params;
    }),
  })),
  withMethods((store, api = inject(ApiResource), http = inject(HttpClient)) => {
    const save = (filters: ContractFilters): void => {
      patchState(store, { filters });
      sessionStorage.setItem(CONTRACT_FILTERS_KEY, JSON.stringify(filters));
    };

    const loadClasses = async (): Promise<void> => {
      patchState(store, { classes: [] });
      try {
        const rows = await api.all<Record<string, any>>('classes', {});
        patchState(store, { classes: rows.filter(row => row['identifier']).map(row => ({ id: String(row['identifier']), text: classText(row) })) });
      } catch {
        patchState(store, { classes: null });
      }
    };

    const runTask = async (key: string, task: () => Promise<string | null>, failure?: string): Promise<void> => {
      patchState(store, { running: key, notice: null, error: null });
      try {
        const message = await task();
        if (message) patchState(store, { notice: message });
      } catch (error: unknown) {
        patchState(store, { error: failure ?? apiErrorMessage(error) });
      } finally {
        patchState(store, { running: null });
      }
    };

    return {
      setTab: (tab: ContractsState['tab']): void => patchState(store, { tab }),

      /** A lista de turmas do filtro só é buscada quando o painel abre (é grande). */
      toggleFilters(): void {
        patchState(store, { filtersOpen: !store.filtersOpen() });
        if (store.filtersOpen() && store.classes() === null) void loadClasses();
      },

      setFilter({ key, value }: FilterPatch): void {
        save({ ...store.filters(), [key]: value ?? EMPTY_CONTRACT_FILTERS[key] });
      },

      preset(preset: PeriodPreset): void {
        const [periodFrom, periodTo] = periodPreset(preset);
        save({ ...store.filters(), periodFrom, periodTo });
      },

      clearFilters(): void {
        sessionStorage.removeItem(CONTRACT_FILTERS_KEY);
        patchState(store, { filters: { ...EMPTY_CONTRACT_FILTERS } });
      },

      syncContracts: () => runTask('contracts', async () => {
        const result = await api.create<{ changes: { from: string; to: string; count: number }[] }>('contracts/status-sync', {});
        const total = result.changes.reduce((sum, change) => sum + change.count, 0);
        patchState(store, ({ version }) => ({ version: version + 1 }));
        return total ? `Atualização dos contratos concluída: ${total} contrato(s) mudaram de situação.` : 'Atualização dos contratos concluída.';
      }),

      syncClasses: () => runTask('classes', async () => {
        await api.create('classes/status-sync', {});
        return 'Situação dos aprendizes atualizada.';
      }),

      concludeContinuing: () => runTask('continuing', async () => {
        const result = await api.create<{ concluded: number }>('classes/conclude-continuing', {});
        return `Turma continuada atualizada: ${result.concluded} matrícula(s) concluída(s).`;
      }),

      /** Baixa o modelo da importação (o legado fazia o mesmo com fetch + link). */
      template: (format: 'xlsx' | 'csv') => runTask(format, async () => {
        const blob = await firstValueFrom(http.get(apiUrl('contracts/import-template'), { params: { format }, responseType: 'blob' }));
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `modelo-contratos.${format}`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        return null;
      }, 'Não foi possível baixar o modelo.'),
    };
  }),
);

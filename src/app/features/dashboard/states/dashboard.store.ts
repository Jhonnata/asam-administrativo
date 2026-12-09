import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { Metric } from '../models/dashboard.metrics';
import { DashboardStats } from '../models/dashboard.models';
import { DashboardService } from '../services/dashboard.service';

const emptyStats: DashboardStats = { apprentice: null, partner: null, classes: null, interview: null, process: null };
const initial = { ...emptyStats, metrics: [] as readonly Metric[], loading: false, loaded: false, updatedAt: null as number | null, error: null as string | null };

export const DashboardStore = signalStore(
  { providedIn: 'root' },
  withState(initial),
  withMethods((store, dashboardService = inject(DashboardService)) => {
    let requests = 0;

    const load = async (metrics: readonly Metric[]): Promise<void> => {
      const request = ++requests;
      patchState(store, { metrics, loading: true, error: null });
      const result = await dashboardService.loadSummaries(metrics);
      /* Trocou de perfil no meio da busca: vale a mais nova. */
      if (request !== requests) return;
      patchState(store, {
        ...result.stats,
        loading: false,
        loaded: true,
        updatedAt: Date.now(),
        error: result.failures ? `Não foi possível carregar ${result.failures} indicador(es). Verifique suas permissões e tente atualizar.` : null,
      });
    };

    return {
      load,
      /** Busca de novo os mesmos indicadores. */
      reload: (): Promise<void> => load(store.metrics()),
      reset(): void {
        requests++;
        patchState(store, initial);
      },
    };
  }),
);

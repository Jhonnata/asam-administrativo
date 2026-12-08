import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { DashboardService } from '../services/dashboard.service';
import { DashboardStats } from '../models/dashboard.models';

const emptyStats: DashboardStats = { apprentice: null, partner: null, classes: null, interview: null, process: null };

export const DashboardStore = signalStore(
  { providedIn: 'root' },
  withState({ ...emptyStats, loading: false, loaded: false, updatedAt: null as number | null, error: null as string | null }),
  withMethods((store, dashboardService = inject(DashboardService)) => ({
    async load(): Promise<void> {
      patchState(store, { loading: true, error: null });
      const result = await dashboardService.loadSummaries();
      patchState(store, {
        ...result.stats,
        loading: false,
        loaded: true,
        updatedAt: Date.now(),
        error: result.failures ? `Não foi possível carregar ${result.failures} indicador(es). Verifique suas permissões e tente atualizar.` : null,
      });
    },
    reset(): void { patchState(store, { ...emptyStats, loading: false, loaded: false, updatedAt: null, error: null }); },
  })),
);

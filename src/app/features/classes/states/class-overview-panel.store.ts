import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { exportClassResumes } from '../class-exports';
import { ClassOverviewPanelState, Totals } from '../models/class-overview-panel.models';

/** Totais do cabeçalho da turma e a exportação dos currículos. */
export const ClassOverviewPanelStore = signalStore(
  withState<ClassOverviewPanelState>({ totals: null, notice: null, error: null, running: null }),
  withComputed(({ totals }) => ({
    /** Divisão dos matriculados por gênero, em % do total (para a barra dos cartões). */
    split: computed(() => {
      const people = totals()?.subscribers;
      const total = people?.total ?? 0;
      const share = (count: number | undefined) => (total ? ((count ?? 0) * 100) / total : 0);
      return { female: share(people?.female), male: share(people?.male), others: share(people?.others) };
    }),
  })),
  withMethods((store, api = inject(ApiResource)) => ({
    setNotice: (notice: string): void => patchState(store, { notice }),

    async loadTotals(id: string): Promise<void> {
      try {
        patchState(store, { totals: (await api.get<{ totals: Totals }>(`classes/${id}/overview`)).totals });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      }
    },

    async exportResumes(record: Record<string, any>): Promise<void> {
      patchState(store, { running: 'resumes', notice: null, error: null });
      try {
        patchState(store, { notice: await exportClassResumes((path, params) => api.get(path, params ?? {}), record) });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      } finally {
        patchState(store, { running: null });
      }
    },
  })),
);

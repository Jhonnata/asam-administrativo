import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { ClassRecord } from '../models/class-overview.models';
import { ClassOverviewState } from '../models/class-overview.models';

/** Estado da página de overview da turma: o registro da turma (`GET classes/{id}`). */
export const ClassOverviewStore = signalStore(
  withState<ClassOverviewState>({ record: null, error: null, version: 0 }),
  withMethods((store, api = inject(ApiResource)) => ({
    async load(id: string): Promise<void> {
      patchState(store, { record: null, error: null });
      try {
        patchState(store, { record: await api.get<ClassRecord>(`classes/${id}`) });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error, 'Não foi possível carregar a turma.') });
      }
    },

    /** Recarrega a turma sem limpar a tela e avisa as abas. */
    async reload(id: string): Promise<void> {
      try {
        patchState(store, { record: await api.get<ClassRecord>(`classes/${id}`), version: store.version() + 1 });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      }
    },
  })),
);

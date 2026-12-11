import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { CrudRow } from '../../crud/models/crud.models';

/** O processo seletivo aberto numa página (visão geral ou inscritos). */
export const ProcessPageStore = signalStore(
  withState<{ record: CrudRow | null; error: string | null }>({ record: null, error: null }),
  withMethods((store, api = inject(ApiResource)) => ({
    clear: (): void => patchState(store, { record: null, error: null }),

    async load(id: string): Promise<void> {
      patchState(store, { error: null });
      try {
        patchState(store, { record: await api.get<CrudRow>(`selection-processes/${id}`) });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      }
    },
  })),
);

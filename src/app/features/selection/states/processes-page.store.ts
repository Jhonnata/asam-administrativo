import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { AuthStore } from '../../auth/states/auth.store';
import { CrudRow } from '../../crud/models/crud.models';

/** Ações da lista de processos em andamento: ativar/desativar e carregar o registro para edição. */
export const ProcessesPageStore = signalStore(
  withState<{ error: string | null }>({ error: null }),
  withMethods((store, api = inject(ApiResource), auth = inject(AuthStore)) => ({
    canEdit: (): boolean => auth.can()('selection-processes', 'update'),

    async setActive(id: string, activated: boolean): Promise<boolean> {
      patchState(store, { error: null });
      try {
        await api.update('selection-processes', id, { activated });
        return true;
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
        return false;
      }
    },

    async record(id: string): Promise<CrudRow | null> {
      patchState(store, { error: null });
      try {
        return await api.get<CrudRow>(`selection-processes/${id}`);
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
        return null;
      }
    },
  })),
);

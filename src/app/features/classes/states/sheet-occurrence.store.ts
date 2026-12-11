import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { CrudOption } from '../../crud/models/crud.models';

/** Ocorrência registrada numa aula. */
export const SheetOccurrenceStore = signalStore(
  withState<{ options: CrudOption[]; saving: boolean; error: string | null }>({ options: [], saving: false, error: null }),
  withMethods((store, api = inject(ApiResource)) => ({
    setError: (error: string | null): void => patchState(store, { error }),

    addOption(value: string): void {
      if (store.options().some(option => option.id === value)) return;
      patchState(store, { options: [...store.options(), { id: value, text: value }] });
    },

    async create(body: Record<string, unknown>): Promise<boolean> {
      patchState(store, { error: null, saving: true });
      try {
        await api.create('occurrences', body);
        return true;
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error, 'Não foi possível registrar a ocorrência.') });
        return false;
      } finally {
        patchState(store, { saving: false });
      }
    },
  })),
);

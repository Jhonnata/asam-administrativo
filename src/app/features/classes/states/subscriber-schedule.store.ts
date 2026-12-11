import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';

/** Horário e carga do contrato do matriculado. */
export const SubscriberScheduleStore = signalStore(
  withState<{ saving: boolean; error: string | null }>({ saving: false, error: null }),
  withMethods((store, api = inject(ApiResource)) => ({
    async save(classId: string, apprentice: string, body: Record<string, unknown>): Promise<boolean> {
      patchState(store, { saving: true, error: null });
      try {
        await api.update(`classes/${classId}/subscribers`, String(apprentice), body);
        return true;
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
        return false;
      } finally {
        patchState(store, { saving: false });
      }
    },
  })),
);

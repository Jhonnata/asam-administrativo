import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';

/** Temas ligados ou desligados para um matriculado. `overrides` guarda o que mudou desde que o painel abriu. */
export const SubscriberLessonsStore = signalStore(
  withState<{ overrides: Record<number, boolean>; saving: number | null; error: string | null }>({ overrides: {}, saving: null, error: null }),
  withMethods((store, api = inject(ApiResource)) => ({
    async toggle(classId: string, apprentice: string, lesson: number, activated: boolean): Promise<boolean> {
      patchState(store, { saving: lesson, error: null });
      try {
        await api.put(`classes/${classId}/subscribers/${apprentice}/lessons/${lesson}`, { activated });
        patchState(store, { overrides: { ...store.overrides(), [lesson]: activated } });
        return true;
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
        return false;
      } finally {
        patchState(store, { saving: null });
      }
    },
  })),
);

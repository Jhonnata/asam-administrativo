import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '@core/models/api-error';
import { AuthStore } from '@core/services/auth.store';
import { ApiResource } from '@shared/services/api-resource';
import { CanvasWorksState, Work } from '../models/games.models';

const INITIAL: CanvasWorksState = { id: '', name: '', points: 0, works: [], term: '', loading: true, saving: false, error: null, formError: null };

/** Trabalhos dos aprendizes num canvas: nota e liberação para editar. */
export const CanvasWorksStore = signalStore(
  withState<CanvasWorksState>(INITIAL),
  withComputed((state, auth = inject(AuthStore)) => ({
    canGrade: computed(() => auth.can()('assessments', 'update')),
    ranking: computed(() => [...state.works()].filter(work => work.finished || work.score > 0)
      .sort((a, b) => b.score - a.score || a.apprentice.name.localeCompare(b.apprentice.name))),
  })),
  withMethods((store, api = inject(ApiResource)) => {
    const reload = async (): Promise<void> => {
      try {
        const works = await api.get<Work[]>(`canvas/${store.id()}/works`, store.term() ? { q: store.term() } : {});
        patchState(store, { works, loading: false, error: null });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error), loading: false });
      }
    };

    return {
      async load(id: string): Promise<void> {
        patchState(store, { id });
        try {
          const canvas = await api.get<{ name: string; score: number | null }>(`canvas/${id}`);
          patchState(store, { name: canvas.name, points: canvas.score ?? 0 });
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error), loading: false });
          return;
        }
        await reload();
      },

      async search(term: string): Promise<void> {
        patchState(store, { term: term.trim() });
        await reload();
      },

      clearFormError(): void {
        patchState(store, { formError: null, saving: false });
      },

      async grade(uuid: string, score: number, editable: boolean): Promise<boolean> {
        patchState(store, { saving: true, formError: null });
        try {
          await api.patch(`canvas/works/${uuid}`, { score, editable });
          patchState(store, { saving: false });
          await reload();
          return true;
        } catch (error: unknown) {
          patchState(store, { saving: false, formError: apiErrorMessage(error) });
          return false;
        }
      },
    };
  }),
);

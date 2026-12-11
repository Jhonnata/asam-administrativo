import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { AssessmentSubscribersState, Row } from '../models/assessment-subscribers.models';

const INITIAL: AssessmentSubscribersState = { base: '', rows: [], subscribers: [], loading: true, notice: null, error: null };

/** Aprendizes de uma avaliação da turma. */
export const AssessmentSubscribersStore = signalStore(
  withState<AssessmentSubscribersState>(INITIAL),
  withComputed(({ rows, subscribers }) => ({
    /** Inscritos da turma que ainda não estão na avaliação. */
    missing: computed(() => {
      const inside = new Set(rows().map(row => row['apprentice']?.['id']));
      return subscribers().filter(option => !inside.has(option.id));
    }),
  })),
  withMethods((store, api = inject(ApiResource)) => {
    const reload = async (): Promise<void> => {
      patchState(store, { loading: true });
      try {
        patchState(store, { rows: await api.get<Row[]>(store.base()) });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      } finally {
        patchState(store, { loading: false });
      }
    };

    const write = async (action: () => Promise<unknown>, notice: string): Promise<boolean> => {
      patchState(store, { error: null, notice: null });
      try {
        await action();
        patchState(store, { notice });
        await reload();
        return true;
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
        return false;
      }
    };

    return {
      async load(base: string, classId: PublicId): Promise<void> {
        patchState(store, { base });
        await reload();
        try {
          const rows = await api.get<Row[]>(`classes/${classId}/subscribers`, { all: 1 });
          patchState(store, { subscribers: rows.map(row => ({ id: row['apprentice']['id'], text: row['apprentice']['name'] })) });
        } catch { /* a avaliação continua utilizável sem a busca de inscritos */ }
      },
      add: (ids: (PublicId | number)[]) => write(() => api.create(store.base(), { apprentice_ids: ids }), 'Aprendiz(es) adicionado(s).'),
      grade: (apprentice: PublicId, grade: number) => write(() => api.update(store.base(), apprentice, { grade }), 'Nota salva.'),
      remove: (key: PublicId) => write(() => api.remove(store.base(), key), 'Aprendiz removido da avaliação.'),
    };
  }),
);

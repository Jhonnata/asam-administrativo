import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { Activity, InitiationState, Person } from '../models/initiation-panel.models';

/** Notas da Iniciação por aprendiz. */
export const InitiationStore = signalStore(
  withState<InitiationState>({ classId: '', activities: [], people: [], maxTotal: 0, notice: null, error: null }),
  withMethods((store, api = inject(ApiResource)) => {
    const load = async (): Promise<void> => {
      try {
        const panel = await api.get<{ activities: Activity[]; max_total: number; apprentices: Person[] }>(`classes/${store.classId()}/initiation`);
        patchState(store, { activities: panel.activities, maxTotal: panel.max_total, people: panel.apprentices });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      }
    };
    return {
      init(classId: string): void {
        patchState(store, { classId });
        void load();
      },
      async save(person: Person): Promise<void> {
        patchState(store, { error: null, notice: null });
        try {
          await api.update(`classes/${store.classId()}/initiation`, person.apprentice_id, {
            activities: person.activities.map(item => ({ subject_id: item.subject_id, grade: item.grade === null || (item.grade as unknown) === '' ? null : Number(item.grade) })),
            psychosocial_observation: person.psychosocial_observation || null,
          });
          patchState(store, { notice: `Notas de ${person.name} salvas.` });
          await load();
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
        }
      },
    };
  }),
);

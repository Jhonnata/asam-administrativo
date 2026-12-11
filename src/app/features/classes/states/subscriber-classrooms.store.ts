import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { ClassCard } from '../models/class-card.models';
import { Row, SubscriberClassroomsState } from '../models/subscriber-classrooms.models';

const INITIAL: SubscriberClassroomsState = { classId: '', apprenticeId: '', rooms: [], all: [], loading: true, saving: false, error: null, notice: null };

/** Atividades socioeducativas de um matriculado. */
export const SubscriberClassroomsStore = signalStore(
  withState<SubscriberClassroomsState>(INITIAL),
  withComputed(({ rooms, all }) => ({
    /** Salas da turma em que o aprendiz ainda não está. */
    missing: computed(() => {
      const inside = new Set(rooms().map(room => room.classroom_id));
      return all().filter(room => !inside.has(String(room['id']))).map(room => ({ id: String(room['id']), text: `${room['subject_name']}${room['employee_name'] ? ' · ' + room['employee_name'] : ''}` }));
    }),
  })),
  withMethods((store, api = inject(ApiResource)) => {
    const base = () => `classes/${store.classId()}/subscribers/${store.apprenticeId()}`;
    const load = async (): Promise<void> => {
      patchState(store, { loading: true });
      try {
        patchState(store, { rooms: (await api.get<ClassCard>(`${base()}/report-card`)).classrooms });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      } finally {
        patchState(store, { loading: false });
      }
    };
    return {
      async init(classId: string, apprenticeId: string): Promise<void> {
        patchState(store, { classId, apprenticeId });
        await load();
        patchState(store, { all: await api.get<Row[]>(`classes/${classId}/classrooms`).catch(() => []) });
      },

      async add(room: number): Promise<boolean> {
        patchState(store, { saving: true, error: null });
        try {
          await api.create(`${base()}/classrooms`, { classroom_id: room });
          patchState(store, { notice: 'Aprendiz adicionado na disciplina.' });
          await load();
          return true;
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error, 'Não foi possível adicionar o aprendiz na disciplina.') });
          return false;
        } finally {
          patchState(store, { saving: false });
        }
      },
    };
  }),
);

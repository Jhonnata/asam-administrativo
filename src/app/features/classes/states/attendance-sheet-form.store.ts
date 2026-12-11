import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { AttendanceSheetFormState, Row } from '../models/attendance-sheet-form.models';

/** Lista de presença: temas e atividades da turma, criação e edição. */
export const AttendanceSheetFormStore = signalStore(
  withState<AttendanceSheetFormState>({ lessons: [], classrooms: [], saving: false, error: null }),
  withMethods((store, api = inject(ApiResource)) => ({
    setError: (error: string | null): void => patchState(store, { error }),

    async load(classId: PublicId): Promise<void> {
      try {
        const [lessons, rooms] = await Promise.all([api.get<Row[]>(`classes/${classId}/lessons`), api.get<Row[]>(`classes/${classId}/classrooms`)]);
        patchState(store, {
          lessons: lessons.map(row => ({ id: `${row['classroom_id']}:${row['lesson_id'] ?? row['id']}`, text: `${row['subject_name'] ?? ''} | ${row['name']}` })),
          classrooms: rooms.map(room => ({ id: room['id'], text: room['subject_name'] })),
        });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      }
    },

    /** Altera a lista `id` ou, sem id, gera uma nova. */
    async save(id: PublicId | null, body: Record<string, unknown>): Promise<boolean> {
      patchState(store, { saving: true, error: null });
      try {
        if (id) await api.update('attendance-sheets', id, body);
        else await api.create('attendance-sheets', body);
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

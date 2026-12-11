import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { AssessmentFormState, Row } from '../models/assessment-form.models';

/** Avaliação nova da turma: teste de conhecimento aplicado ou lista avulsa. */
export const AssessmentFormStore = signalStore(
  withState<AssessmentFormState>({ classrooms: [], tests: [], saving: false, error: null }),
  withMethods((store, api = inject(ApiResource)) => ({
    setError: (error: string | null): void => patchState(store, { error }),

    async load(classId: PublicId, withTests: boolean): Promise<void> {
      try {
        const rooms = await api.get<Row[]>(`classes/${classId}/classrooms`);
        patchState(store, { classrooms: rooms.map(room => ({ id: room['id'], text: room['subject_name'] })) });
        if (withTests) patchState(store, { tests: (await api.all<Row>('knowledge-tests')).map(row => ({ id: row['id'], text: row['name'] })) });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      }
    },

    async create(resource: 'knowledge-tests/class-applications' | 'exams', body: Record<string, unknown>): Promise<boolean> {
      patchState(store, { saving: true, error: null });
      try {
        await api.create(resource, body);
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

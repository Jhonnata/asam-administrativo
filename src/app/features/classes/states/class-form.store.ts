import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { withForm } from '../../../shared/states/with-form';
import { CrudOption } from '../../crud/models/crud.models';
import { courseText } from '../class.utils';
import { Row } from '../models/class-form.models';

/** Listas de apoio e gravação da turma. */
export const ClassFormStore = signalStore(
  withState<{ courses: CrudOption[]; groups: CrudOption[]; loadError: string | null }>({ courses: [], groups: [], loadError: null }),
  withForm(),
  withMethods((store, api = inject(ApiResource)) => ({
    async loadOptions(): Promise<void> {
      try {
        const [courses, groups] = await Promise.all([api.all<Row>('courses', {}), api.all<Row>('class-groups', {})]);
        patchState(store, {
          courses: courses.map(row => ({ id: row['id'], text: courseText(row) })),
          groups: groups.map(row => ({ id: row['id'], text: String(row['name']) })),
        });
      } catch (error: unknown) {
        patchState(store, { loadError: apiErrorMessage(error) });
      }
    },

    async save(id: PublicId | null, body: Record<string, unknown>): Promise<Row | null> {
      let result: Row | null = null;
      const ok = await store.submit(async () => {
        result = id ? await api.update<Row>('classes', id, body) : await api.create<Row>('classes', body);
      });
      return ok ? result : null;
    },
  })),
);

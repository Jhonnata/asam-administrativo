import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../../core/api-url';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { withForm } from '../../../shared/states/with-form';
import { CourseFormOptions, Option } from '../models/course-form.models';

/** Listas de apoio e gravação do curso. */
export const CourseFormStore = signalStore(
  withState<CourseFormOptions>({ modalities: [], certificates: [], subjects: [], nextCourses: [] }),
  withForm(),
  withMethods((store, api = inject(ApiResource), http = inject(HttpClient)) => {
    const active = (resource: string) => api.all<Option>(resource, { active: 1 }).catch(() => [] as Option[]);
    return {
      async loadOptions(editingId: number | null): Promise<void> {
        const [modalities, certificates, subjects, courses] = await Promise.all([
          active('modalities'),
          active('certificates'),
          editingId ? Promise.resolve([]) : active('subjects'),
          active('courses'),
        ]);
        patchState(store, { modalities, certificates, subjects, nextCourses: courses.filter(course => course.id !== editingId) });
      },

      /** Grava; na criação liga as atividades escolhidas (a v2 liga uma a uma). */
      async save(id: PublicId | null, body: Record<string, unknown>, subjects: PublicId[]): Promise<Record<string, any> | null> {
        let result: Record<string, any> | null = null;
        const ok = await store.submit(async () => {
          if (id) {
            result = await api.update<Record<string, any>>('courses', id, body);
            return;
          }
          result = await api.create<Record<string, any>>('courses', body);
          for (const subject of subjects) await firstValueFrom(http.put(apiUrl(`courses/${result['id']}/subjects/${subject}`), {}));
        });
        return ok ? result : null;
      },
    };
  }),
);

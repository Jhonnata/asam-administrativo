import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { withForm } from '../../../shared/states/with-form';
import { ClassGroupFormOptions, CourseSubject, Option } from '../models/class-group-form.models';

const INITIAL: ClassGroupFormOptions = { courses: [], educators: [], lessons: [], groups: [], subjects: [] };

/** Listas de apoio e gravação do grupo de turmas. */
export const ClassGroupFormStore = signalStore(
  withState<ClassGroupFormOptions>(INITIAL),
  withForm(),
  withComputed(({ lessons }) => ({
    lessonOptions: computed(() => lessons().map(lesson => ({ id: lesson.id, name: lesson.name }))),
  })),
  withMethods((store, api = inject(ApiResource)) => {
    const all = (resource: string, params: Record<string, number> = {}) => api.all<Option>(resource, params).catch(() => [] as Option[]);
    return {
      /** Na edição só interessa a lista "Evoluir para". */
      async loadGroups(current: PublicId): Promise<void> {
        const rows = await api.all<Record<string, any>>('class-groups').catch(() => []);
        patchState(store, {
          groups: rows.filter(group => group['id'] !== current)
            .map(group => ({ id: String(group['id']), name: `${group['name']}${group['course_name'] ? ` (${group['course_name']})` : ''}` })),
        });
      },

      async loadOptions(): Promise<void> {
        const [courses, educators, lessons] = await Promise.all([
          all('courses', { active: 1 }),
          all('employees', { active: 1, designation_id: 4 }),
          all('lessons', { active: 1 }),
        ]);
        patchState(store, { courses, educators, lessons });
      },

      async loadSubjects(course: PublicId | null): Promise<CourseSubject[]> {
        patchState(store, { subjects: [] });
        if (!course) return [];
        const subjects = await api.get<CourseSubject[]>(`courses/${course}/subjects`).catch(() => []);
        patchState(store, { subjects });
        return subjects;
      },

      /** A v2 cria o grupo e as turmas juntos. */
      async save(id: PublicId | null, body: Record<string, unknown>): Promise<Record<string, any> | null> {
        let result: Record<string, any> | null = null;
        const ok = await store.submit(async () => {
          result = id
            ? await api.update<Record<string, any>>('class-groups', id, body)
            : await api.create<Record<string, any>>('class-groups', body);
        });
        return ok ? result : null;
      },
    };
  }),
);

import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { CrudOption } from '../../crud/models/crud.models';
import { ClassStructureState, ListKey, Mode, Row } from '../models/class-structure.models';

const INITIAL: ClassStructureState = {
  classId: '', rooms: [], lessons: [], applications: [], lessonTerm: '', mode: null, busy: false, loading: true, error: null, notice: null,
  subjects: [], employees: [], lessonCatalog: [], tests: [],
};

/** Atividades socioeducativas, temas e testes de uma turma. */
export const ClassStructureStore = signalStore(
  withState<ClassStructureState>(INITIAL),
  withComputed(({ lessons, lessonTerm }) => ({
    filteredLessons: computed(() => {
      const term = lessonTerm().trim().toLowerCase();
      return term ? lessons().filter(row => `${row['name']} ${row['subject_name']}`.toLowerCase().includes(term)) : lessons();
    }),
    classLessons: computed<CrudOption[]>(() => lessons().map(row => ({ id: row['lesson_id'], text: `${row['name']} · ${row['subject_name']}` }))),
  })),
  withMethods((store, api = inject(ApiResource)) => {
    const base = () => `classes/${store.classId()}`;

    const load = async (): Promise<void> => {
      try {
        const [rooms, lessons, applications] = await Promise.all([
          api.get<Row[]>(`${base()}/classrooms`),
          api.get<Row[]>(`${base()}/lessons`),
          api.get<Row[]>('knowledge-tests/class-applications', { class_id: store.classId(), scheduled: 0, per_page: 200 }),
        ]);
        patchState(store, { rooms, lessons, applications });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      }
      patchState(store, { loading: false });
    };

    const run = async (action: () => Promise<unknown>, notice: string): Promise<boolean> => {
      patchState(store, { busy: true, error: null, notice: null });
      try {
        await action();
        patchState(store, { notice });
        await load();
        return true;
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
        return false;
      } finally {
        patchState(store, { busy: false });
      }
    };

    const loadList = async (key: ListKey, resource: string, params: Record<string, number> = {}): Promise<void> => {
      if (store[key]().length) return;
      try {
        const options = (await api.all<Row>(resource, params)).map(row => ({ id: row['id'], text: String(row['name'] ?? '') }));
        patchState(store, { [key]: options });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      }
    };

    return {
      init(classId: string): void {
        patchState(store, { classId });
        void load();
      },
      setLessonTerm: (lessonTerm: string): void => patchState(store, { lessonTerm }),
      setError: (error: string): void => patchState(store, { error }),
      close: (): void => patchState(store, { mode: null }),

      /** Abre um dos formulários do painel, buscando a lista que ele usa só na primeira vez. */
      open(mode: Mode): void {
        patchState(store, { mode, error: null, notice: null });
        if (mode.kind === 'subject') void loadList('subjects', 'subjects');
        if (mode.kind === 'room') void loadList('employees', 'employees', { designation_id: 4 });
        if (mode.kind === 'lessons') void loadList('lessonCatalog', 'lessons');
        if (mode.kind === 'knowledge') void loadList('tests', 'knowledge-tests');
      },

      /** Grava o formulário aberto e o fecha quando dá certo. */
      async submit(method: 'post' | 'patch', path: string, body: Record<string, unknown>, notice: string): Promise<boolean> {
        const slash = path.lastIndexOf('/');
        const ok = await run(() => (method === 'post' ? api.create(path, body) : api.update(path.slice(0, slash), path.slice(slash + 1), body)), notice);
        if (ok) patchState(store, { mode: null });
        return ok;
      },
      saveWorkload: (room: number, workload: number | null) => run(() => api.update('classrooms', room, { workload }), 'Carga horária atualizada.'),
      removeRoom: (room: number) => run(() => api.remove(`${base()}/classrooms`, room), 'Atividade socioeducativa removida.'),
      removeLesson: (room: number, lesson: number) => run(() => api.remove(`${base()}/classrooms/${room}/lessons`, lesson), 'Tema removido.'),
      removeApplication: (application: PublicId) => run(() => api.remove('knowledge-tests/class-applications', application), 'Teste de conhecimento removido.'),
    };
  }),
);

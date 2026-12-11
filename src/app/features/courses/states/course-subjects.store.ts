import { HttpClient } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../core/api-error';
import { apiUrl } from '../../../core/api-url';
import { ApiResource } from '../../../shared/services/api-resource';
import { CourseSubject, CourseSubjectsState, Mode, Option } from '../models/course-subjects.models';

const INITIAL: CourseSubjectsState = { courseId: '', subjects: [], allSubjects: [], classifications: [], loading: true, busy: false, error: '', formError: '', mode: null };

/** Atividades socioeducativas de um curso e as classificações de cada uma. */
export const CourseSubjectsStore = signalStore(
  withState<CourseSubjectsState>(INITIAL),
  withComputed(state => ({
    available: computed(() => {
      const linked = new Set(state.subjects().map(subject => subject.id));
      return state.allSubjects().filter(subject => !linked.has(subject.id));
    }),
    classificationOptions: computed(() => {
      const linked = new Set((state.mode()?.subject.classifications ?? []).map(item => item.id));
      return state.classifications().filter(item => !linked.has(item.id)).map(item => ({ ...item, name: `${item.name} (${item.abbreviation})` }));
    }),
  })),
  withMethods((store, api = inject(ApiResource), http = inject(HttpClient)) => {
    const put = (path: string, body: object = {}) => firstValueFrom(http.put(apiUrl(path), body));
    const del = (path: string) => firstValueFrom(http.delete(apiUrl(path)));
    const classificationPath = (subject: number, classification: number) => `subjects/${subject}/courses/${store.courseId()}/classifications/${classification}`;

    const reload = async (): Promise<void> => {
      patchState(store, { loading: true });
      try {
        const subjects = await api.get<CourseSubject[]>(`courses/${store.courseId()}/subjects`);
        const current = store.mode();
        const subject = current && subjects.find(item => item.id === current.subject.id);
        patchState(store, { subjects, mode: current && subject ? { ...current, subject } : null });
      } catch (error) {
        patchState(store, { error: apiErrorMessage(error, 'Não foi possível carregar as atividades do curso.') });
      } finally {
        patchState(store, { loading: false });
      }
    };

    /** Executa uma alteração e recarrega; o erro aparece no painel aberto, ou no topo. */
    const act = async (work: () => Promise<unknown>, closePanel = false): Promise<boolean> => {
      patchState(store, { busy: true, error: '', formError: '' });
      try {
        await work();
        if (closePanel) patchState(store, { mode: null });
        await reload();
        return true;
      } catch (error) {
        const message = apiErrorMessage(error, 'Não foi possível concluir.');
        patchState(store, store.mode() ? { formError: message } : { error: message });
        return false;
      } finally {
        patchState(store, { busy: false });
      }
    };

    const loadClassifications = async (): Promise<void> => {
      patchState(store, { classifications: await api.all<Option>('classifications', { active: 1 }).catch(() => []) });
    };

    return {
      async load(courseId: string): Promise<void> {
        patchState(store, { courseId });
        const [allSubjects] = await Promise.all([api.all<Option>('subjects', { active: 1 }).catch(() => []), loadClassifications(), reload()]);
        patchState(store, { allSubjects });
      },
      setFormError: (formError: string): void => patchState(store, { formError }),
      open: (mode: Mode): void => patchState(store, { mode, formError: '' }),
      close: (): void => patchState(store, { mode: null }),

      addSubjects: (ids: number[]) => act(async () => {
        for (const subject of ids) await put(`courses/${store.courseId()}/subjects/${subject}`);
      }),
      removeSubject: (id: number) => act(() => del(`courses/${store.courseId()}/subjects/${id}`)),
      createClassification: (subject: number, body: Record<string, unknown>) => act(async () => {
        await api.create(`subjects/${subject}/courses/${store.courseId()}/classifications`, body);
        await loadClassifications();
      }, true),
      linkClassification: (subject: number, classification: number, performance: number) => act(() => put(classificationPath(subject, classification), { performance }), true),
      savePerformance: (subject: number, classification: number, performance: number) => act(() => put(classificationPath(subject, classification), { performance })),
      removeClassification: (subject: number, classification: number) => act(() => del(classificationPath(subject, classification))),
    };
  }),
);

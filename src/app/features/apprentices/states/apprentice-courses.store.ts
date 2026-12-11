import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { Attempt, CourseCard, CoursesState, Performance } from '../models/apprentice-courses.models';

const mean = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0);

const INITIAL: CoursesState = { apprenticeId: '', cards: [], attempts: [], attemptsLoading: true, tests: [], applying: false, attemptError: '', attemptNotice: '' };

/** Cursos de um aprendiz (desempenho por turma) e testes de personalidade sem turma. */
export const ApprenticeCoursesStore = signalStore(
  withState<CoursesState>(INITIAL),
  withMethods((store, api = inject(ApiResource)) => {
    const patchCard = (classId: PublicId, changes: Partial<CourseCard>): void =>
      patchState(store, ({ cards }) => ({ cards: cards.map(card => (card.classId === classId ? { ...card, ...changes } : card)) }));

    const loadCard = async (classId: PublicId): Promise<void> => {
      try {
        const data = await api.get<Performance>(`classes/${classId}/subscribers/${store.apprenticeId()}/performance`);
        patchCard(classId, { loading: false, data, performance: mean(data.classrooms.map(room => room.performance)), average: mean(data.classrooms.map(room => room.average)) });
      } catch (error) {
        patchCard(classId, { loading: false, error: apiErrorMessage(error, 'Não foi possível carregar o desempenho.') });
      }
    };

    const loadAttempts = async (): Promise<void> => {
      patchState(store, { attemptsLoading: true });
      try {
        patchState(store, { attempts: await api.get<Attempt[]>(`apprentices/${store.apprenticeId()}/personality-attempts`) });
      } catch (error) {
        patchState(store, { attemptError: apiErrorMessage(error, 'Não foi possível carregar os testes de personalidade.') });
      } finally {
        patchState(store, { attemptsLoading: false });
      }
    };

    const loadTests = async (): Promise<void> => {
      const rows = await api.all<{ id: number; name: string; activated?: boolean; published?: boolean }>('personality-tests').catch(() => []);
      patchState(store, { tests: rows.filter(row => row.activated !== false && row.published !== false).map(row => ({ id: row.id, text: row.name })) });
    };

    return {
      loadCard,

      load(apprenticeId: string, classes: { id: PublicId; name: string }[]): void {
        patchState(store, {
          apprenticeId,
          cards: classes.map(item => ({ classId: item.id, className: item.name, loading: true, error: '', data: null, performance: 0, average: 0, open: false })),
        });
        for (const item of classes) void loadCard(item.id);
        void loadAttempts();
        void loadTests();
      },

      toggle: (card: CourseCard): void => patchCard(card.classId, { open: !card.open }),

      /** Aplica um teste; devolve `true` quando aplicou. */
      async apply(testId: number | null): Promise<boolean> {
        patchState(store, { attemptError: '', attemptNotice: '' });
        if (!testId) { patchState(store, { attemptError: 'Selecione um teste ativo.' }); return false; }
        patchState(store, { applying: true });
        try {
          await api.create(`apprentices/${store.apprenticeId()}/personality-attempts`, { test_id: testId });
          patchState(store, { attemptNotice: 'Teste aplicado ao aprendiz.' });
          await loadAttempts();
          return true;
        } catch (error) {
          patchState(store, { attemptError: apiErrorMessage(error, 'Não foi possível aplicar o teste.') });
          return false;
        } finally {
          patchState(store, { applying: false });
        }
      },

      async attemptAction(attempt: Attempt, action: 'reapply' | 'reset'): Promise<void> {
        patchState(store, { attemptError: '', attemptNotice: '' });
        try {
          await api.create(`personality-attempts/${attempt.id}/${action}`, {});
          patchState(store, { attemptNotice: 'Operação realizada com sucesso.' });
          await loadAttempts();
        } catch (error) {
          patchState(store, { attemptError: apiErrorMessage(error, 'Não foi possível alterar a tentativa.') });
        }
      },
    };
  }),
);

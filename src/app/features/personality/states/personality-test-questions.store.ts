import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { TestQuestion, TestQuestionsState } from '../models/personality-test-questions.models';
import { personalityQuestionOptions } from './personality-question-options';

const INITIAL: TestQuestionsState = { testId: '', questions: [], options: [], loading: true, saving: false, error: null, notice: null };

/** Questões de um teste de personalidade. */
export const PersonalityTestQuestionsStore = signalStore(
  withState<TestQuestionsState>(INITIAL),
  withComputed(({ questions, options }) => ({
    /** O select não oferece questões que já estão no teste. */
    available: computed(() => {
      const used = new Set(questions().map(item => item.question_id));
      return options().filter(option => !used.has(String(option.id)));
    }),
  })),
  withMethods((store, api = inject(ApiResource)) => {
    const path = () => `personality-tests/${store.testId()}/questions`;
    const flash = (notice: string) => {
      patchState(store, { notice });
      setTimeout(() => { if (store.notice() === notice) patchState(store, { notice: null }); }, 4000);
    };

    return {
      async load(testId: string, type: string): Promise<void> {
        patchState(store, { testId, loading: true });
        try {
          const [questions, options] = await Promise.all([api.get<TestQuestion[]>(path()), personalityQuestionOptions(api, type)]);
          patchState(store, { questions, options });
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
        } finally {
          patchState(store, { loading: false });
        }
      },

      async add(body: Record<string, unknown>): Promise<boolean> {
        patchState(store, { saving: true, error: null });
        try {
          patchState(store, { questions: await api.create<TestQuestion[]>(path(), body) });
          flash('Questão adicionada ao teste.');
          return true;
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
          return false;
        } finally {
          patchState(store, { saving: false });
        }
      },

      async remove(question: PublicId): Promise<boolean> {
        patchState(store, { error: null });
        try {
          await api.remove(path(), question);
          patchState(store, { questions: store.questions().filter(item => item.question_id !== question) });
          flash('Questão removida do teste.');
          return true;
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
          return false;
        }
      },
    };
  }),
);

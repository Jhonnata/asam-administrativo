import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '@core/models/api-error';
import { AuthStore } from '@core/services/auth.store';
import { PublicId } from '@core/utils/public-id';
import { ApiResource } from '@shared/services/api-resource';
import { Participant, QuizResultsState, RankingEntry, Review } from '../models/games.models';

const INITIAL: QuizResultsState = { id: '', name: '', participants: [], ranking: [], review: null, loading: true, reviewing: false, saving: false, error: null, reviewError: null };

/** Quem fez o quiz, o ranking e a correção das respostas abertas. */
export const QuizResultsStore = signalStore(
  withState<QuizResultsState>(INITIAL),
  withComputed((_, auth = inject(AuthStore)) => ({
    canGrade: computed(() => auth.can()('assessments', 'update')),
  })),
  withMethods((store, api = inject(ApiResource)) => {
    const reload = async (): Promise<void> => {
      try {
        const [participants, ranking] = await Promise.all([
          api.get<Participant[]>(`quizzes/${store.id()}/participants`),
          api.get<RankingEntry[]>(`quizzes/${store.id()}/ranking`),
        ]);
        patchState(store, { participants, ranking, loading: false });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error), loading: false });
      }
    };

    const loadReview = async (apprentice: PublicId): Promise<void> => {
      try {
        const review = await api.get<Review>(`quizzes/${store.id()}/participants/${apprentice}/answers`);
        patchState(store, { review, reviewing: false });
      } catch (error: unknown) {
        patchState(store, { reviewError: apiErrorMessage(error), reviewing: false });
      }
    };

    return {
      async load(id: string): Promise<void> {
        patchState(store, { id });
        try {
          const quiz = await api.get<{ name: string }>(`quizzes/${id}`);
          patchState(store, { name: quiz.name });
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error), loading: false });
          return;
        }
        await reload();
      },

      async open(apprentice: PublicId): Promise<void> {
        patchState(store, { review: null, reviewError: null, reviewing: true });
        await loadReview(apprentice);
      },

      async grade(answer: string, grade: number, note: string): Promise<void> {
        const apprentice = store.review()?.apprentice.id;
        if (apprentice === undefined) return;
        patchState(store, { saving: true, reviewError: null });
        try {
          await api.patch(`quizzes/answers/${answer}`, { grade, note: note.trim() || null });
          await Promise.all([loadReview(apprentice), reload()]);
        } catch (error: unknown) {
          patchState(store, { reviewError: apiErrorMessage(error) });
        } finally {
          patchState(store, { saving: false });
        }
      },
    };
  }),
);

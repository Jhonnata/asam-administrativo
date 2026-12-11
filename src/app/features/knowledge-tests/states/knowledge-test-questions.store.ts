import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { TestQuestionsPanelState } from '../models/knowledge-test-form.models';
import { knowledgeQuestionOptions } from './knowledge-question-options';

/** Inclusão de questões num teste de conhecimento. */
export const KnowledgeTestQuestionsStore = signalStore(
  withState<TestQuestionsPanelState>({ options: [], version: 0, saving: false, error: null, notice: null }),
  withMethods((store, api = inject(ApiResource)) => ({
    async loadOptions(): Promise<void> {
      try {
        patchState(store, { options: await knowledgeQuestionOptions(api) });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      }
    },

    /** `version` muda a cada inclusão para a tabela buscar de novo. */
    async add(testId: number, body: Record<string, unknown>): Promise<boolean> {
      patchState(store, { saving: true, error: null });
      try {
        await api.create(`knowledge-tests/${testId}/questions`, body);
        const notice = 'Questão adicionada ao teste.';
        patchState(store, { version: store.version() + 1, notice });
        setTimeout(() => { if (store.notice() === notice) patchState(store, { notice: null }); }, 4000);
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

import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { withForm } from '../../../shared/states/with-form';
import { CrudOption } from '../../crud/models/crud.models';
import { knowledgeQuestionOptions } from './knowledge-question-options';

/** Cadastro do teste de conhecimento. */
export const KnowledgeTestFormStore = signalStore(
  withState<{ options: CrudOption[]; loadError: string | null }>({ options: [], loadError: null }),
  withForm(),
  withMethods((store, api = inject(ApiResource)) => ({
    async loadOptions(): Promise<void> {
      try {
        patchState(store, { options: await knowledgeQuestionOptions(api) });
      } catch (error: unknown) {
        patchState(store, { loadError: apiErrorMessage(error) });
      }
    },

    async save(id: number | null, body: Record<string, unknown>): Promise<Record<string, any> | null> {
      let result: Record<string, any> | null = null;
      const ok = await store.submit(async () => {
        result = id
          ? await api.update<Record<string, any>>('knowledge-tests', id, body)
          : await api.create<Record<string, any>>('knowledge-tests', body);
      });
      return ok ? result : null;
    },
  })),
);

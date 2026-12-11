import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { withForm } from '../../../shared/states/with-form';
import { CrudOption } from '../../crud/models/crud.models';
import { personalityQuestionOptions } from './personality-question-options';

/** Cadastro do teste de personalidade. */
export const PersonalityTestFormStore = signalStore(
  withState<{ type: string | null; options: CrudOption[]; loadError: string | null }>({ type: null, options: [], loadError: null }),
  withForm(),
  withMethods((store, api = inject(ApiResource)) => ({
    /** Questões do tipo escolhido; a resposta de um tipo que já foi trocado é descartada. */
    async loadOptions(type: string | null): Promise<void> {
      patchState(store, { type, options: [], loadError: null });
      if (!type) return;
      try {
        const options = await personalityQuestionOptions(api, type);
        if (store.type() === type) patchState(store, { options });
      } catch (error: unknown) {
        patchState(store, { loadError: apiErrorMessage(error) });
      }
    },

    async save(id: number | null, body: Record<string, unknown>): Promise<Record<string, any> | null> {
      let result: Record<string, any> | null = null;
      const ok = await store.submit(async () => {
        result = id
          ? await api.update<Record<string, any>>('personality-tests', id, body)
          : await api.create<Record<string, any>>('personality-tests', body);
      });
      return ok ? result : null;
    },
  })),
);

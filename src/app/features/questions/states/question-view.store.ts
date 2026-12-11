import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { ApiResource } from '../../../shared/services/api-resource';

/** Questão completa (com as alternativas), para a prévia. */
export const QuestionViewStore = signalStore(
  withState<{ question: Record<string, any> | null }>({ question: null }),
  withMethods((store, api = inject(ApiResource)) => ({
    /** Em caso de falha a prévia fica com os dados da linha. */
    async load(id: string): Promise<boolean> {
      try {
        patchState(store, { question: await api.get<Record<string, any>>(`questions/${id}`) });
        return true;
      } catch {
        return false;
      }
    },
  })),
);

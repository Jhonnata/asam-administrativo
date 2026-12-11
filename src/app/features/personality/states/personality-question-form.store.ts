import { inject } from '@angular/core';
import { signalStore, withMethods, withState, patchState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { withForm } from '../../../shared/states/with-form';
import { AlternativeBody } from '../models/personality-question-form.models';
import { PersonalityAlternative } from '../models/personality-traits.models';

/** Cadastro da questão de personalidade e das alternativas dela. */
export const PersonalityQuestionFormStore = signalStore(
  withState<{ alternatives: PersonalityAlternative[]; loadError: string | null }>({ alternatives: [], loadError: null }),
  withForm(),
  withMethods((store, api = inject(ApiResource)) => ({
    async loadAlternatives(id: number): Promise<PersonalityAlternative[] | null> {
      try {
        const question = await api.get<Record<string, any>>(`personality-questions/${id}`);
        const alternatives = (question['alternatives'] as PersonalityAlternative[] | undefined) ?? [];
        patchState(store, { alternatives });
        return alternatives;
      } catch (error: unknown) {
        patchState(store, { loadError: apiErrorMessage(error) });
        return null;
      }
    },

    async create(body: Record<string, unknown>): Promise<Record<string, any> | null> {
      let result: Record<string, any> | null = null;
      const ok = await store.submit(async () => { result = await api.create<Record<string, any>>('personality-questions', body); });
      return ok ? result : null;
    },

    /**
     * Altera a questão e, se ela ainda não foi respondida (`alternatives` não nulo), grava só as
     * alternativas que mudaram: no DISC elas são casadas pelo fator; nos demais, pela posição.
     */
    async update(id: number, body: Record<string, unknown>, alternatives: AlternativeBody[] | null, disc: boolean): Promise<Record<string, any> | null> {
      let result: Record<string, any> | null = null;
      const ok = await store.submit(async () => {
        result = await api.update<Record<string, any>>('personality-questions', id, body);
        for (const [index, alternative] of (alternatives ?? []).entries()) {
          const existing = disc ? store.alternatives().find(item => item.trait === alternative.trait) : store.alternatives()[index];
          if (!existing) await api.create(`personality-questions/${id}/alternatives`, alternative);
          else if (existing.text !== alternative.text || existing.trait !== alternative.trait || existing.score !== alternative.score) {
            await api.update(`personality-questions/${id}/alternatives`, existing.id, alternative);
          }
        }
      });
      return ok ? result : null;
    },
  })),
);

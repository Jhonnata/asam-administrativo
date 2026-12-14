import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '@core/models/api-error';
import { PublicId } from '@core/utils/public-id';
import { ApiResource } from '@shared/services/api-resource';
import { Answers, ApplicantDetails, ProfileState, Subscriber, SubscriberKnowledge } from '../models/subscriber-profile.models';

/** Ficha de um inscrito: dados recarregados depois de cada ação e respostas dos testes. */
export const SubscriberProfileStore = signalStore(
  withState<ProfileState>({ processId: '', subscriber: null, error: null, notice: null, busy: false, answers: {}, person: null }),
  withMethods((store, api = inject(ApiResource)) => {
    const path = () => `selection-processes/${store.processId()}`;

    /** Busca a inscrição de novo (a lista só é recarregada por trás). */
    const reload = async (number: string): Promise<void> => {
      const rows = await api.get<Subscriber[]>(`${path()}/subscribers`, { q: number, per_page: 10 }).catch(() => []);
      const subscriber = rows.find(row => row.number === number);
      if (subscriber) patchState(store, { subscriber });
    };

    const loadAnswers = async (test: SubscriberKnowledge): Promise<void> => {
      const key = test.subscriber_uuid;
      patchState(store, { error: null });
      try {
        const result = await api.get<Answers>(`${path()}/knowledge-tests/${test.uuid}/subscribers/${key}/answers`);
        patchState(store, ({ answers }) => ({ answers: { ...answers, [key]: result } }));
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      }
    };

    return {
      loadAnswers,
      setContext: (processId: PublicId): void => patchState(store, { processId: String(processId) }),

      /** Mostra ou esconde o cadastro completo do candidato. */
      async togglePerson(applicantId: number | string): Promise<void> {
        if (store.person()) { patchState(store, { person: null }); return; }
        patchState(store, { error: null });
        try {
          patchState(store, { person: await api.get<ApplicantDetails>(`applicants/${applicantId}`) });
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
        }
      },

      /** Executa uma ação sobre a inscrição; devolve `false` quando é cancelada ou falha. */
      async run(number: string, action: () => Promise<string | null>, changed: () => void): Promise<boolean> {
        patchState(store, { busy: true, error: null, notice: null });
        try {
          const message = await action();
          if (message === null) return false;
          patchState(store, { notice: message });
          changed();
          await reload(number);
          return true;
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
          return false;
        } finally {
          patchState(store, { busy: false });
        }
      },

      async toggleAnswers(test: SubscriberKnowledge): Promise<void> {
        const key = test.subscriber_uuid;
        if (store.answers()[key]) {
          const { [key]: _, ...answers } = store.answers();
          patchState(store, { answers });
          return;
        }
        await loadAnswers(test);
      },
    };
  }),
);

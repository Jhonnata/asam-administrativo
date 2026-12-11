import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage, fieldErrors } from '../../../core/api-error';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { AuthStore } from '../../auth/states/auth.store';
import { Found } from '../models/find-applicant.models';

interface State {
  busy: boolean;
  searched: boolean;
  results: Found[];
  error: string | null;
  errors: Record<string, string>;
}

const EMPTY: State = { busy: false, searched: false, results: [], error: null, errors: {} };

/** Inscrever no processo um candidato já cadastrado ou cadastrá-lo na hora. */
export const AddApplicantStore = signalStore(
  withState<State>(EMPTY),
  withComputed((_, auth = inject(AuthStore)) => ({
    canRegister: computed(() => auth.can()('apprentices', 'create')),
  })),
  withMethods((store, api = inject(ApiResource)) => {
    const run = async <T>(task: () => Promise<T>): Promise<T | null> => {
      patchState(store, { busy: true, error: null, errors: {} });
      try {
        return await task();
      } catch (error: unknown) {
        const fields = fieldErrors(error);
        const messages = Object.values(fields).filter(Boolean);
        patchState(store, { errors: fields, error: messages.length ? messages.join(' ') : apiErrorMessage(error) });
        return null;
      } finally {
        patchState(store, { busy: false });
      }
    };

    const subscribe = (processId: string, who: Record<string, unknown>, skipRules: boolean) =>
      api.create(`selection-processes/${processId}/subscribers`, { ...who, ...(skipRules ? { skip_period: true, skip_birth: true } : {}) });

    return {
      reset: (): void => patchState(store, EMPTY),

      async search(params: Record<string, string>): Promise<void> {
        const results = await run(() => api.get<Found[]>('applicants/search', params));
        if (results) patchState(store, { results, searched: true });
      },

      async enroll(processId: string, applicantId: PublicId | number, skipRules: boolean): Promise<boolean> {
        return (await run(async () => { await subscribe(processId, { applicant_id: applicantId }, skipRules); return true; })) ?? false;
      },

      /** Cadastra e inscreve. Se a inscrição for recusada, o candidato fica cadastrado e aparece para nova tentativa. */
      async register(processId: string, body: Record<string, string>, skipRules: boolean): Promise<boolean> {
        const created = await run(() => api.create<Found>('applicants', body));
        if (!created) return false;
        patchState(store, { results: [created], searched: true });
        return (await run(async () => { await subscribe(processId, { applicant_id: created.id }, skipRules); return true; })) ?? false;
      },
    };
  }),
);

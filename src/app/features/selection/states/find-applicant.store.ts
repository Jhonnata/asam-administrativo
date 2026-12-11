import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage, fieldErrors } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { AuthStore } from '../../auth/states/auth.store';
import { FindApplicantState, Found } from '../models/find-applicant.models';

/** Busca de candidato por e-mail ou CPF e correção do acesso dele. */
export const FindApplicantStore = signalStore(
  withState<FindApplicantState>({ searching: false, searched: false, results: [], error: null, notice: null, errors: {}, saving: null }),
  withComputed((_, auth = inject(AuthStore)) => ({
    canEdit: computed(() => auth.can()('apprentices', 'update')),
  })),
  withMethods((store, api = inject(ApiResource)) => ({
    async search(email: string, cpf: string): Promise<boolean> {
      patchState(store, { searching: true, error: null, notice: null });
      try {
        const params: Record<string, string> = {};
        if (email.trim()) params['email'] = email.trim();
        const digits = cpf.replace(/\D/g, '');
        if (digits.length === 11) params['cpf'] = digits;
        patchState(store, { results: await api.get<Found[]>('applicants/search', params), searched: true });
        return true;
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
        return false;
      } finally {
        patchState(store, { searching: false });
      }
    },

    async update(id: number, body: Record<string, string>): Promise<boolean> {
      patchState(store, { saving: id, errors: {}, error: null });
      try {
        const updated = await api.update<Found>('applicants', id, body);
        patchState(store, ({ results }) => ({
          results: results.map(row => (row.id === id ? { ...row, email: updated.email } : row)),
          notice: body['password'] ? 'Acesso atualizado: informe a nova senha ao candidato.' : 'E-mail atualizado.',
        }));
        return true;
      } catch (error: unknown) {
        patchState(store, { errors: fieldErrors(error), error: apiErrorMessage(error) });
        return false;
      } finally {
        patchState(store, { saving: null });
      }
    },
  })),
);

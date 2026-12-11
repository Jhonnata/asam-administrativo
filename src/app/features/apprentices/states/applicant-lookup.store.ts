import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../core/api-error';
import { apiUrl } from '../../../core/api-url';
import { Found, LookupState } from '../models/applicant-lookup.models';

/** "Pesquisar Dados": acha o candidato por e-mail ou CPF e troca e-mail e senha. */
export const ApplicantLookupStore = signalStore(
  withState<LookupState>({ searching: false, saving: false, message: '', updateMessage: '', updated: false, found: null }),
  withMethods((store, http = inject(HttpClient)) => ({
    async search(rawEmail: string, rawCpf: string): Promise<Found | null> {
      const email = rawEmail.trim();
      const cpf = rawCpf.replace(/\D/g, '');
      patchState(store, { message: '', found: null });
      if (!email && !cpf) { patchState(store, { message: 'Informe o e-mail ou o CPF.' }); return null; }
      if (cpf && cpf.length !== 11) { patchState(store, { message: 'Informe um CPF válido.' }); return null; }
      patchState(store, { searching: true });
      try {
        const params: Record<string, string> = { ...(email ? { email } : {}), ...(cpf ? { cpf } : {}) };
        const body = await firstValueFrom(http.get<{ data: Found[] }>(apiUrl('applicants/search'), { params }));
        const person = body.data?.[0];
        if (!person) { patchState(store, { message: 'O CPF ou e-mail informado não está cadastrado!' }); return null; }
        patchState(store, { found: person, updateMessage: '' });
        return person;
      } catch (error) {
        patchState(store, { message: apiErrorMessage(error, 'Não foi possível pesquisar.') });
        return null;
      } finally {
        patchState(store, { searching: false });
      }
    },

    async update(person: Found, newEmail: string, password: string): Promise<boolean> {
      const payload: Record<string, string> = {};
      const email = newEmail.trim();
      if (email && email !== person.email) payload['email'] = email;
      if (password) payload['password'] = password;
      patchState(store, { updated: false });
      if (!Object.keys(payload).length) { patchState(store, { updateMessage: 'Altere o e-mail ou informe uma nova senha.' }); return false; }
      if (payload['password'] && payload['password'].length < 8) { patchState(store, { updateMessage: 'A senha deve ter ao menos 8 caracteres.' }); return false; }
      patchState(store, { saving: true });
      try {
        await firstValueFrom(http.patch(apiUrl(`applicants/${person.id}`), payload));
        patchState(store, { found: { ...person, email: payload['email'] ?? person.email }, updated: true, updateMessage: 'Candidato alterado.' });
        return true;
      } catch (error) {
        patchState(store, { updateMessage: apiErrorMessage(error, 'Não foi possível alterar o candidato.') });
        return false;
      } finally {
        patchState(store, { saving: false });
      }
    },
  })),
);

import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../core/api-error';
import { apiUrl } from '../../../core/api-url';
import { camelData } from '../../../core/case';
import { ApiRecord, ApprenticeFormState, ZipAddress } from '../models/apprentice-form-page.models';

const INITIAL: ApprenticeFormState = { saving: false, saved: false, message: '', cepMessage: '', educations: [], maritalStatuses: [], states: [], cities: [] };

/** a tabela de cidades não tem acento ("SAO PAULO") e cadastros antigos/ViaCEP têm ("SÃO PAULO") */
const plain = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleUpperCase('pt-BR').trim();

/** Cadastro do aprendiz: listas de apoio, CEP, gravação e foto. */
export const ApprenticeFormStore = signalStore(
  withState<ApprenticeFormState>(INITIAL),
  withMethods((store, http = inject(HttpClient)) => {
    const list = <T>(path: string, params: Record<string, number> = {}): Promise<T[]> =>
      firstValueFrom(http.get<{ data: T[] }>(apiUrl(path), { params })).then(body => body.data ?? []).catch(() => []);

    return {
      setMessage: (message: string): void => patchState(store, { message }),

      loadLookups(): void {
        void list<{ id: number; name: string }>('schooling', { all: 1, active: 1 }).then(educations => patchState(store, { educations }));
        void list<{ id: string; name: string }>('marital-statuses').then(maritalStatuses => patchState(store, { maritalStatuses }));
        void list<{ abbreviation: string; name: string }>('states').then(states => patchState(store, { states }));
      },

      async load(id: string): Promise<ApiRecord | null> {
        try {
          return camelData<ApiRecord>(await firstValueFrom(http.get<{ data: unknown }>(apiUrl(`apprentices/${id}`))));
        } catch {
          patchState(store, { message: 'Não foi possível carregar os dados do aprendiz.' });
          return null;
        }
      },

      /**
       * Cidades da UF. `current` é a cidade gravada (ou vinda do CEP): devolve o nome como está na lista,
       * e a mantém na lista quando não existe nela.
       */
      async loadCities(state: string | null, current: () => string): Promise<string | null> {
        patchState(store, { cities: [] });
        if (!state) return null;
        const rows = await list<{ name: string }>(`states/${state}/cities`);
        const city = current();
        const match = city ? rows.find(row => plain(row.name) === plain(city)) : undefined;
        patchState(store, { cities: city && !match ? [{ name: city }, ...rows] : rows });
        return match?.name ?? city;
      },

      /** CEP completo pelo ViaCEP (como o legado). */
      async lookupZip(raw: string): Promise<ZipAddress | null> {
        const zip = raw.replace(/\D/g, '');
        patchState(store, { cepMessage: '' });
        if (zip.length !== 8) return null;
        try {
          const data = await (await fetch(`https://viacep.com.br/ws/${zip}/json/`)).json() as ZipAddress;
          if (data.erro) { patchState(store, { cepMessage: 'CEP não encontrado.' }); return null; }
          return data;
        } catch {
          patchState(store, { cepMessage: 'Não foi possível consultar o CEP.' });
          return null;
        }
      },

      /** Cria (sem id) ou altera; devolve o id do aprendiz salvo. */
      async save(id: string, payload: ApiRecord): Promise<string | null> {
        patchState(store, { saving: true, saved: false, message: '' });
        try {
          const result = id
            ? await firstValueFrom(http.patch<{ data: ApiRecord }>(apiUrl(`apprentices/${id}`), payload))
            : await firstValueFrom(http.post<{ data: ApiRecord }>(apiUrl('apprentices'), payload));
          patchState(store, { saved: true, message: 'Aprendiz salvo com sucesso.' });
          return String(result?.data?.['id'] ?? id);
        } catch (error) {
          patchState(store, { message: apiErrorMessage(error, 'Não foi possível salvar o aprendiz. Verifique os dados e tente novamente.') });
          return null;
        } finally {
          patchState(store, { saving: false });
        }
      },

      async uploadPhoto(id: string, file: File): Promise<boolean> {
        const body = new FormData();
        body.append('photo', file);
        try {
          await firstValueFrom(http.post(apiUrl(`apprentices/${id}/photo`), body));
          patchState(store, { saved: true, message: 'Foto atualizada com sucesso.' });
          return true;
        } catch (error) {
          patchState(store, { saved: false, message: apiErrorMessage(error, 'Não foi possível enviar a foto.') });
          return false;
        }
      },
    };
  }),
);

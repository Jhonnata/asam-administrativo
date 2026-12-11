import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage, fieldErrors } from '../../../core/api-error';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { CrudRow } from '../../crud/models/crud.models';
import { classText } from '../contracts.utils';
import { ContractFormState, Row } from '../models/contract-form.models';

/** Listas e gravação do formulário de contrato. */
export const ContractFormStore = signalStore(
  withState<ContractFormState>({ apprentices: [], partners: [], classes: [], saving: false, error: null, errors: {} }),
  withMethods((store, api = inject(ApiResource)) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const fail = (error: unknown): void => patchState(store, { error: apiErrorMessage(error) });

    return {
      async loadPartners(): Promise<void> {
        try {
          const rows = await api.all<Row>('partners', {});
          patchState(store, { partners: rows.map(row => ({ id: row['id'], text: `${row['name']} - (${row['cnpj'] ?? ''})` })) });
        } catch (error: unknown) {
          fail(error);
        }
      },

      /** Ao editar, o legado lista as turmas do aprendiz; ao cadastrar, todas. As já gravadas continuam na lista. */
      async loadClasses(apprentice: PublicId | null, saved: Row[]): Promise<void> {
        try {
          const rows = apprentice ? await api.get<Row[]>(`apprentices/${apprentice}/classes`) : await api.all<Row>('classes', {});
          const options = rows.filter(row => row['identifier']).map(row => ({ id: String(row['identifier']), text: classText(row) }));
          const known = new Set(options.map(option => option.id));
          const kept = saved.filter(item => item['identifier'] && !known.has(String(item['identifier'])))
            .map(item => ({ id: String(item['identifier']), text: classText(item) }));
          patchState(store, { classes: [...kept, ...options] });
        } catch (error: unknown) {
          fail(error);
        }
      },

      /** Como o select2 do legado: busca a partir de 3 letras, esperando parar de digitar. */
      searchApprentices(term: string, chosenId: PublicId | null): void {
        clearTimeout(timer);
        if (term.trim().length < 3) return;
        timer = setTimeout(async () => {
          try {
            const rows = await api.get<Row[]>('apprentices', { q: term.trim(), per_page: 20 });
            const chosen = store.apprentices().find(option => option.id === chosenId);
            const found = rows.map(row => ({ id: row['id'], text: `${row['name']}${row['email'] ? ' · ' + row['email'] : ''}` }));
            patchState(store, { apprentices: chosen && !found.some(option => option.id === chosen.id) ? [chosen, ...found] : found });
          } catch (error: unknown) {
            fail(error);
          }
        }, 300);
      },

      setErrors: (errors: Record<string, string>): void => patchState(store, { errors }),

      clearError(key: string): void {
        if (!store.errors()[key]) return;
        const { [key]: _, ...errors } = store.errors();
        patchState(store, { errors });
      },

      /** Grava; devolve o contrato salvo ou `null` quando a API recusa. */
      async save(id: PublicId | null, body: Record<string, unknown>): Promise<CrudRow | null> {
        patchState(store, { saving: true, error: null });
        try {
          return id ? await api.update<CrudRow>('contracts', id, body) : await api.create<CrudRow>('contracts', body);
        } catch (error: unknown) {
          patchState(store, { errors: fieldErrors(error), error: apiErrorMessage(error) });
          return null;
        } finally {
          patchState(store, { saving: false });
        }
      },
    };
  }),
);

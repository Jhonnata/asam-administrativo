import { inject } from '@angular/core';
import { signalStore, withMethods } from '@ngrx/signals';
import { PublicId } from '@core/utils/public-id';
import { ApiResource } from '../services/api-resource';
import { withForm } from './with-form';

/** Formulário simples de cadastro: cria (sem id) ou altera um registro de um recurso da v2. */
export const RecordFormStore = signalStore(
  withForm(),
  withMethods((store, api = inject(ApiResource)) => ({
    /** Devolve o registro salvo, ou `null` quando a API recusa (os erros ficam em `form`). */
    async save(resource: string, id: PublicId | number | null, body: Record<string, unknown>): Promise<Record<string, any> | null> {
      let result: Record<string, any> | null = null;
      const ok = await store.submit(async () => {
        result = id === null
          ? await api.create<Record<string, any>>(resource, body)
          : await api.update<Record<string, any>>(resource, id as string, body);
      });
      return ok ? result : null;
    },
  })),
);

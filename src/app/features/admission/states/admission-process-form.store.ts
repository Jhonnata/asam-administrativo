import { inject } from '@angular/core';
import { signalStore, withMethods } from '@ngrx/signals';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { withForm } from '../../../shared/states/with-form';

/** Gravação do formulário de processo de admissão. */
export const AdmissionProcessFormStore = signalStore(
  withForm(),
  withMethods((store, api = inject(ApiResource)) => ({
    /** Grava; devolve o processo salvo ou `null` quando a API recusa. */
    async save(id: PublicId | null, body: Record<string, unknown>): Promise<Record<string, any> | null> {
      let result: Record<string, any> | null = null;
      await store.submit(async () => {
        result = id
          ? await api.update<Record<string, any>>('admission-processes', id, body)
          : await api.create<Record<string, any>>('admission-processes', body);
      });
      return result;
    },
  })),
);

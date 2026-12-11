import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { FileManagerAccess, FileManagerState } from '../models/file-manager-page.models';

/** Endereço do gerenciador de arquivos do site, entregue pela API já com a chave de acesso. */
export const FileManagerStore = signalStore(
  withState<FileManagerState>({ url: null, loading: true, error: null, version: 0 }),
  withMethods((store, api = inject(ApiResource)) => ({
    async load(): Promise<void> {
      try {
        const access = await api.get<FileManagerAccess>('file-manager');
        patchState(store, { url: access.configured ? access.url : null });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error, 'Não foi possível abrir o gerenciador de arquivos.') });
      } finally {
        patchState(store, { loading: false });
      }
    },
    reload: (): void => patchState(store, ({ version }) => ({ version: version + 1 })),
    popupBlocked: (): void => patchState(store, { error: 'O bloqueador de pop-up impediu a janela. Libere pop-ups para este endereço e tente de novo.' }),
  })),
);

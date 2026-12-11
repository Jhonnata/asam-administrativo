import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../core/api-error';
import { apiUrl } from '../../../core/api-url';
import { ImportResult, ImportState } from '../models/apprentice-import.models';

/** Envio da planilha de aprendizes. */
export const ApprenticeImportStore = signalStore(
  withState<ImportState>({ file: null, importing: false, message: '' }),
  withMethods((store, http = inject(HttpClient)) => ({
    select: (file: File | null): void => patchState(store, { file, message: '' }),

    async upload(): Promise<boolean> {
      const file = store.file();
      if (!file || store.importing()) return false;
      patchState(store, { importing: true, message: '' });
      const body = new FormData();
      body.append('file', file);
      try {
        const result = (await firstValueFrom(http.post<{ data: ImportResult }>(apiUrl('apprentices/import'), body))).data;
        patchState(store, { file: null, message: `Importação concluída. Inseridos: ${result.inserted} · Atualizados: ${result.updated} · Sem mudança: ${result.unchanged} · Rejeitados: ${result.rejected.length}.` });
        return true;
      } catch (error) {
        patchState(store, { message: apiErrorMessage(error, 'Não foi possível importar a planilha. Verifique o formato e tente novamente.') });
        return false;
      } finally {
        patchState(store, { importing: false });
      }
    },
  })),
);

import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../core/api-error';
import { apiUrl } from '../../../core/api-url';
import { CrudImportState, ImportResult } from '../models/crud-import.models';

/** Planilha escolhida e o resultado da simulação ou da importação. */
export const CrudImportStore = signalStore(
  withState<CrudImportState>({ file: null, busy: false, error: null, result: null, simulated: false }),
  withMethods((store, http = inject(HttpClient)) => ({
    choose: (file: File | null): void => patchState(store, { file, result: null, error: null }),

    /** Devolve `true` quando gravou de verdade. */
    async send(path: string, dryRun: boolean): Promise<boolean> {
      const file = store.file();
      if (!file) return false;
      const body = new FormData();
      body.append('file', file);
      body.append('dry_run', dryRun ? '1' : '0');
      patchState(store, { busy: true, error: null });
      try {
        const response = await firstValueFrom(http.post<{ data: ImportResult }>(apiUrl(path), body));
        patchState(store, { result: { ...response.data, rejected: response.data.rejected ?? [] }, simulated: dryRun });
        return !dryRun;
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error, 'Não foi possível ler a planilha. Confira o formato e tente de novo.') });
        return false;
      } finally {
        patchState(store, { busy: false });
      }
    },
  })),
);

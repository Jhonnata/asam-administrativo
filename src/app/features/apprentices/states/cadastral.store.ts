import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../../core/api-url';
import { camelKeys } from '../../../core/case';
import { CadastralState, CadastralRow, HistoryItem } from '../models/apprentice-cadastral-page.models';

/** Atualização cadastral: liberação por aprendiz e histórico dos envios. */
export const CadastralStore = signalStore(
  withState<CadastralState>({ selected: null, history: [], loadingHistory: false }),
  withMethods((store, http = inject(HttpClient)) => {
    const open = async (row: CadastralRow): Promise<void> => {
      patchState(store, { selected: row, loadingHistory: true, history: [] });
      try {
        const body = await firstValueFrom(http.get<{ data: unknown[] }>(apiUrl(`apprentices/${row.id}/cadastral`)));
        patchState(store, { history: camelKeys<HistoryItem[]>(body.data ?? []) });
      } catch {
        patchState(store, { history: [] });
      } finally {
        patchState(store, { loadingHistory: false });
      }
    };
    return {
      open,
      close: (): void => patchState(store, { selected: null }),

      async setOpen(row: CadastralRow, value: boolean): Promise<boolean> {
        try {
          await firstValueFrom(http.put(apiUrl(`apprentices/${row.id}/cadastral`), { open: value }));
          // a linha é do grid: muda no próprio objeto para aparecer sem recarregar
          row.cadastralOpen = value;
          return true;
        } catch {
          return false;
        }
      },

      async decide(item: HistoryItem, status: string, justification: string): Promise<boolean> {
        try {
          await firstValueFrom(http.post(apiUrl(`cadastral-updates/${item.id}/decision`), { status, justification }));
          const selected = store.selected();
          if (selected) await open(selected);
          return true;
        } catch {
          return false;
        }
      },
    };
  }),
);

import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { classOptionText } from '../class.utils';
import { ClassTransferState, Row } from '../models/class-transfer.models';

/** Aprendizes em andamento, busca da turma de destino e a transferência. */
export const ClassTransferStore = signalStore(
  withState<ClassTransferState>({ apprentices: [], classes: [], saving: false, error: null }),
  withMethods((store, api = inject(ApiResource)) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    return {
      setError: (error: string): void => patchState(store, { error }),

      async load(classId: PublicId): Promise<void> {
        try {
          const rows = await api.get<Row[]>(`classes/${classId}/subscribers`, { all: 1, status: 'inProgress' });
          patchState(store, { apprentices: rows.map(row => ({ id: row['apprentice']['id'], text: `${row['apprentice']['name']}${row['apprentice']['cpf'] ? ' · ' + row['apprentice']['cpf'] : ''}` })) });
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
        }
      },

      /** Turmas de destino a partir de 3 letras; a já escolhida continua na lista e a atual fica de fora. */
      search(term: string, chosen: unknown, current: PublicId): void {
        clearTimeout(timer);
        if (term.trim().length < 3) return;
        timer = setTimeout(async () => {
          try {
            const rows = await api.get<Row[]>('classes', { q: term.trim(), per_page: 30 });
            const kept = store.classes().filter(option => option.id === chosen);
            const found = rows.filter(row => row['id'] !== chosen && row['id'] !== current).map(row => ({ id: row['id'], text: classOptionText(row) }));
            patchState(store, { classes: [...kept, ...found] });
          } catch (error: unknown) {
            patchState(store, { error: apiErrorMessage(error) });
          }
        }, 300);
      },

      async transfer(target: unknown, body: Record<string, unknown>): Promise<boolean> {
        patchState(store, { saving: true, error: null });
        try {
          await api.create(`classes/${target}/subscribers`, body);
          return true;
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
          return false;
        } finally {
          patchState(store, { saving: false });
        }
      },
    };
  }),
);

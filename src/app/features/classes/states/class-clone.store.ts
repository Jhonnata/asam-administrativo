import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { classOptionText } from '../class.utils';
import { ClassCloneState, Row } from '../models/class-clone.models';

/** Busca de turmas e duplicação. */
export const ClassCloneStore = signalStore(
  withState<ClassCloneState>({ options: [], saving: false, error: null }),
  withMethods((store, api = inject(ApiResource)) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    return {
      /** Busca a partir de 3 letras; as turmas já escolhidas continuam na lista. */
      search(term: string, chosen: PublicId[]): void {
        clearTimeout(timer);
        if (term.trim().length < 3) return;
        timer = setTimeout(async () => {
          try {
            const rows = await api.get<Row[]>('classes', { q: term.trim(), per_page: 30 });
            const kept = store.options().filter(option => chosen.includes(option.id as PublicId));
            const found = rows.filter(row => !chosen.includes(row['id'])).map(row => ({ id: row['id'], text: classOptionText(row) }));
            patchState(store, { options: [...kept, ...found] });
          } catch (error: unknown) {
            patchState(store, { error: apiErrorMessage(error) });
          }
        }, 300);
      },

      async clone(classIds: PublicId[]): Promise<boolean> {
        patchState(store, { saving: true, error: null });
        try {
          await api.create('classes/clone', { class_ids: classIds });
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

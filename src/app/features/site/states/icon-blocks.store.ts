import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '@core/models/api-error';
import { AuthStore } from '@core/services/auth.store';
import { PublicId } from '@core/utils/public-id';
import { ApiResource } from '@shared/services/api-resource';
import { IconBlock, IconBlocksState, IconBlockValue } from '../models/site.models';

/** Blocos de ícones do site: cadastro, edição e remoção (o site exige três ativos). */
export const IconBlocksStore = signalStore(
  withState<IconBlocksState>({ saving: false, formError: null, notice: null, error: null, version: 0 }),
  withComputed((_, auth = inject(AuthStore)) => ({
    permissions: computed(() => ({
      create: auth.can()('site', 'create'),
      update: auth.can()('site', 'update'),
      delete: auth.can()('site', 'delete'),
    })),
  })),
  withMethods((store, api = inject(ApiResource)) => {
    const changed = (notice: string): void => {
      patchState(store, state => ({ notice, error: null, version: state.version + 1 }));
      setTimeout(() => { if (store.notice() === notice) patchState(store, { notice: null }); }, 4000);
    };

    return {
      changed,

      clearFormError(): void {
        patchState(store, { formError: null, saving: false });
      },

      async save(id: PublicId | null, value: IconBlockValue): Promise<boolean> {
        const body = {
          title: value.title.trim(), caption: value.caption.trim() || null, color: value.color || null, icon: value.icon || null,
          btn: value.btn.trim() || null, btn_link: value.btnLink.trim() || null, activated: value.activated,
        };
        patchState(store, { saving: true, formError: null });
        try {
          await (id === null ? api.create('site/icon-blocks', body) : api.update('site/icon-blocks', id, body));
          patchState(store, { saving: false });
          changed(id === null ? 'Bloco cadastrado.' : 'Bloco atualizado.');
          return true;
        } catch (error: unknown) {
          patchState(store, { saving: false, formError: apiErrorMessage(error) });
          return false;
        }
      },

      async remove(block: IconBlock): Promise<void> {
        try {
          await api.remove('site/icon-blocks', block.id);
          changed('Bloco removido.');
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
        }
      },
    };
  }),
);

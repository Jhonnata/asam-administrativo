import { inject, Type } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { CrudRow, DetailAction, DetailConfig, DetailTab } from '../models/crud.models';
import { DetailPageState } from '../models/detail-page.models';

/** Registro da tela de detalhe, a aba aberta e as ações do cabeçalho. */
export const DetailPageStore = signalStore(
  withState<DetailPageState>({ record: null, error: null, notice: null, refreshed: 0, active: null, outlet: null }),
  withMethods((store, api = inject(ApiResource)) => {
    const select = async (tab: DetailTab): Promise<void> => {
      patchState(store, { active: tab, outlet: null });
      if (tab.component) patchState(store, { outlet: await tab.component() as Type<unknown> });
    };

    /** Busca o registro e, na primeira vez, abre a aba pedida no endereço (ou a primeira). */
    const load = async (config: DetailConfig, id: string, tabs: DetailTab[], wanted: string | null): Promise<void> => {
      patchState(store, { error: null });
      try {
        patchState(store, { record: await api.get<CrudRow>(`${config.resource}/${id}`, config.params ?? {}) });
        const first = tabs.find(tab => tab.key === wanted) ?? tabs[0];
        if (first && !store.active()) await select(first);
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      }
    };

    return {
      select,
      load,
      /** Outro registro na mesma rota: esquece o anterior. */
      clear: (): void => patchState(store, { record: null, active: null }),
      clearMessages: (): void => patchState(store, { error: null, notice: null }),
      markRefreshed: (): void => patchState(store, state => ({ refreshed: state.refreshed + 1 })),
      /** Dispara a ação no servidor; devolve `true` quando deu certo. */
      async run(action: DetailAction, id: string): Promise<boolean> {
        try {
          await api.create(action.path(id), action.body ?? {});
          patchState(store, { notice: action.done });
          return true;
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
          return false;
        }
      },
    };
  }),
);

import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { Family, PartnerBranchesState } from '../models/partner-branches.models';

/** Matriz e filiais de uma empresa, achadas pela raiz do CNPJ. */
export const PartnerBranchesStore = signalStore(
  withState<PartnerBranchesState>({ family: null, loading: false, error: null }),
  withComputed(({ family }) => ({
    members: computed(() => {
      const current = family();
      return current ? [...(current.matrix ? [current.matrix] : []), ...current.branches] : [];
    }),
  })),
  withMethods((store, api = inject(ApiResource)) => ({
    async load(root: string): Promise<void> {
      patchState(store, { loading: true, error: null });
      try {
        patchState(store, { family: await api.get<Family>(`partners/cnpj/${root}/branches`) });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      } finally {
        patchState(store, { loading: false });
      }
    },
  })),
);

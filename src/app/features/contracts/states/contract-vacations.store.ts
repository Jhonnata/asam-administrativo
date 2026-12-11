import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage, fieldErrors } from '../../../core/api-error';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { AuthStore } from '../../auth/states/auth.store';
import { printApprenticeBadge, printApprenticeBadgeV2 } from '../contract-badge';
import { BadgeContract } from '../models/contract-badge.models';
import { VacationFormValue, VacationsState } from '../models/contract-vacations.models';

/** Férias e suspensões de um contrato, e os crachás dele. */
export const ContractVacationsStore = signalStore(
  withState<VacationsState>({ saving: false, printing: false, error: null, badgeError: null, errors: {}, version: 0 }),
  withComputed((_, auth = inject(AuthStore)) => ({
    canCreate: computed(() => auth.can()('contracts', 'create')),
  })),
  withMethods((store, api = inject(ApiResource)) => ({
    /** Inclui o período; devolve `false` quando falta campo ou a API recusa. */
    async add(contract: PublicId, value: VacationFormValue): Promise<boolean> {
      const errors: Record<string, string> = {};
      if (!value.startedAt) errors['started_at'] = 'Informe da data de Início';
      if (!value.endedAt) errors['ended_at'] = 'Informe da data de Término';
      patchState(store, { errors });
      if (Object.keys(errors).length) return false;
      patchState(store, { saving: true, error: null });
      try {
        await api.create(`contracts/${contract}/vacations`, { started_at: value.startedAt, ended_at: value.endedAt, type: value.type, note: value.note.trim() || null });
        patchState(store, ({ version }) => ({ version: version + 1 }));
        return true;
      } catch (error: unknown) {
        patchState(store, { errors: fieldErrors(error), error: apiErrorMessage(error) });
        return false;
      } finally {
        patchState(store, { saving: false });
      }
    },

    async badge(contract: BadgeContract, version: 1 | 2): Promise<void> {
      patchState(store, { printing: true, badgeError: null });
      try {
        await (version === 1 ? printApprenticeBadge(contract) : printApprenticeBadgeV2(contract));
      } catch (error: unknown) {
        patchState(store, { badgeError: error instanceof Error ? error.message : 'Não foi possível gerar o crachá.' });
      } finally {
        patchState(store, { printing: false });
      }
    },
  })),
);

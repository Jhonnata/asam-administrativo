import { HttpClient } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '@core/models/api-error';
import { apiUrl } from '@core/services/api-url';
import { AuthStore } from '@core/services/auth.store';
import { PublicId } from '@core/utils/public-id';
import { ApiResource } from '@shared/services/api-resource';
import { exportAbsences } from '../absences-exports';
import { EMPTY_ABSENCE_FILTERS } from '../configs/absences.configs';
import { AbsenceFilters, AbsenceRow, AbsencesState, Justification } from '../models/absences.models';

const INITIAL: AbsencesState = { filters: EMPTY_ABSENCE_FILTERS, classes: [], partners: [], notice: null, error: null, saving: false, formError: null, exporting: null, version: 0 };

/** Filtros da tela no formato da API. Como o legado: só turmas com contrato (ou de ambientação), salvo se a turma escolhida não tiver. */
export function absenceParams(filters: AbsenceFilters, withContract: boolean): Record<string, string> {
  const params: Record<string, string> = {};
  if (withContract) params['only_with_contract'] = '1';
  if (filters.apprentice) params['apprentice_id'] = String(filters.apprentice.id);
  if (filters.classId) params['class_id'] = String(filters.classId);
  if (filters.partnerId) params['partner_id'] = String(filters.partnerId);
  if (filters.tag) params['tag'] = filters.tag;
  return params;
}

/** Estado do Controle de Faltas: filtros, opções, lançamentos na linha e exportação. */
export const AbsencesStore = signalStore(
  withState<AbsencesState>(INITIAL),
  withComputed((state, auth = inject(AuthStore)) => {
    const withContract = computed(() => state.classes().find(item => item.id === state.filters().classId)?.onlyWithContract ?? true);
    return {
      withContract,
      params: computed(() => absenceParams(state.filters(), withContract())),
      canWrite: computed(() => auth.can()('classes', 'update') || auth.can()('classes', 'create')),
    };
  }),
  withMethods((store, api = inject(ApiResource), http = inject(HttpClient)) => {
    const flash = (notice: string): void => {
      patchState(store, state => ({ notice, version: state.version + 1 }));
      setTimeout(() => { if (store.notice() === notice) patchState(store, { notice: null }); }, 4000);
    };

    const mark = async (row: AbsenceRow, body: object, message: string): Promise<boolean> => {
      patchState(store, { saving: true, error: null, formError: null });
      try {
        await api.patch(`attendance-sheets/${row.sheet_id}/subscribers/${row.apprentice.id}`, body);
        patchState(store, { saving: false });
        flash(message);
        return true;
      } catch (error: unknown) {
        patchState(store, { saving: false, formError: apiErrorMessage(error), error: apiErrorMessage(error) });
        return false;
      }
    };

    return {
      async loadOptions(): Promise<void> {
        const [classes, partners] = await Promise.all([
          api.all<{ id: PublicId; name: string; only_with_contract: boolean }>('classes').catch(() => []),
          api.all<{ id: PublicId; name: string; cnpj: string | null }>('partners').catch(() => []),
        ]);
        patchState(store, {
          classes: classes.map(item => ({ id: item.id, text: item.name, onlyWithContract: item.only_with_contract })),
          partners: partners.map(item => ({ id: item.id, text: item.cnpj ? `${item.name} - (${item.cnpj})` : item.name })),
        });
      },

      async searchApprentices(term: string): Promise<{ id: string; text: string; sub?: string }[]> {
        const found = await firstValueFrom(http.get<{ data: { id: PublicId; name: string; cpf: string | null; email: string | null }[] }>(apiUrl('apprentices'), { params: { q: term, per_page: 15 } }));
        return (found.data ?? []).map(item => ({ id: String(item.id), text: item.name, sub: item.cpf ?? item.email ?? undefined }));
      },

      setFilters(filters: Partial<AbsenceFilters>): void {
        patchState(store, state => ({ filters: { ...state.filters, ...filters }, version: state.version + 1 }));
      },

      clearFilters(): void {
        patchState(store, state => ({ filters: EMPTY_ABSENCE_FILTERS, version: state.version + 1 }));
      },

      resetForm(): void {
        patchState(store, { formError: null, saving: false });
      },

      justify: (row: AbsenceRow, value: Justification) => mark(row, { justified: value.justified.trim() || null, justified_from: value.from || null, justified_to: value.to || null }, 'Justificativa gravada.'),

      note: (row: AbsenceRow, note: string) => mark(row, { note: note.trim() || null }, 'Observação gravada.'),

      tag: (row: AbsenceRow, tag: string | null) => mark(row, { tag }, 'Etiqueta alterada.'),

      /** Excel/PDF com todas as páginas do filtro atual. */
      async export(format: 'xlsx' | 'pdf'): Promise<void> {
        patchState(store, { exporting: format, error: null });
        try {
          const rows: AbsenceRow[] = [];
          for (let page = 1; page <= 200; page++) {
            const body = await firstValueFrom(http.get<{ data: AbsenceRow[]; meta?: { last_page?: number } }>(apiUrl('attendance-sheets/absences'), { params: { ...store.params(), page, per_page: 100 } }));
            rows.push(...(body.data ?? []));
            if (!body.meta || page >= (body.meta.last_page ?? 1) || !body.data?.length) break;
          }
          exportAbsences(format, rows);
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
        } finally {
          patchState(store, { exporting: null });
        }
      },
    };
  }),
);

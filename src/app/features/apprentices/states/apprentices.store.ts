import { HttpClient } from '@angular/common/http';
import { computed, effect, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { apiUrl } from '@core/services/api-url';
import { camelKeys } from '@core/utils/case';
import { remoteTable } from '@shared/grid/utils/remote-table';
import { PublicId } from '@core/utils/public-id';
import { ApiResource } from '@shared/services/api-resource';
import { exportApprentices } from '../apprentices-exports';
import { APPRENTICE_FILTERS_KEY } from '../configs/apprentices.configs';
import { ApprenticeRow } from '../models/apprentice.models';
import { printApprenticeRecord } from '@shared/services/apprentice-record';
import { ApprenticesState, SavedFilters } from '../models/apprentices-page.models';

function savedFilters(): SavedFilters {
  try { return JSON.parse(localStorage.getItem(APPRENTICE_FILTERS_KEY) ?? '{}') as SavedFilters; } catch { return {}; }
}

/** Lista de aprendizes: filtros, exportação, edição na célula e ficha. */
export const ApprenticesStore = signalStore(
  withState<ApprenticesState>(() => {
    const saved = savedFilters();
    return {
      search: '', status: saved.status ?? '', registration: saved.registration ?? '', classId: saved.classId ?? null,
      classes: [], exporting: null, importOpen: false,
    };
  }),
  withComputed(state => {
    /** Filtros da lista, também usados na exportação. */
    const filters = computed(() => ({
      ...(state.search().trim() ? { q: state.search().trim().slice(0, 100) } : {}),
      ...(state.status() ? { active: state.status() } : {}),
      ...(state.registration().trim() ? { ra: state.registration().trim() } : {}),
      ...(state.classId() ? { class_id: state.classId()! } : {}),
    }));
    return {
      filters,
      filtersApplied: computed(() => Boolean(state.search().trim() || state.status() || state.registration().trim() || state.classId())),
      remote: computed(() => remoteTable('apprentices', { include: 'contracts,classes', with_comments: 1, ...filters() }, { name: 'name', birthdate: 'birthdate', ra: 'ra' })),
    };
  }),
  withMethods((store, api = inject(ApiResource), http = inject(HttpClient)) => ({
    setSearch: (search: string): void => patchState(store, { search }),
    setStatus: (status: string): void => patchState(store, { status }),
    setRegistration: (registration: string): void => patchState(store, { registration }),
    setClass: (classId: PublicId | null): void => patchState(store, { classId }),
    clearFilters: (): void => patchState(store, { classId: null, search: '', status: '', registration: '' }),
    toggleImport: (importOpen: boolean): void => patchState(store, { importOpen }),

    async loadClasses(): Promise<void> {
      patchState(store, { classes: await api.all<{ id: number; name: string }>('classes', { active: 1 }).catch(() => []) });
    },

    persistCell: (request: { rowId: string | number | null; field: string; value: unknown }) =>
      http.patch(apiUrl(`apprentices/${request.rowId}`), { [request.field]: request.field === 'activated' ? Boolean(request.value) : request.value }),

    async export(format: 'xlsx' | 'pdf'): Promise<void> {
      patchState(store, { exporting: format });
      try {
        exportApprentices(format, camelKeys<ApprenticeRow[]>(await api.all<unknown>('apprentices', { include: 'classes', ...store.filters() })));
      } finally {
        patchState(store, { exporting: null });
      }
    },

    /** Ficha completa do legado (downloadStudentRecord); devolve a mensagem quando falha. */
    async printRecord(row: ApprenticeRow): Promise<string | null> {
      try {
        await printApprenticeRecord(http, row.id);
        return null;
      } catch (error) {
        return error instanceof Error ? error.message : 'Não foi possível gerar a ficha.';
      }
    },
  })),
  withHooks({
    onInit(store) {
      effect(() => localStorage.setItem(APPRENTICE_FILTERS_KEY, JSON.stringify({ status: store.status(), registration: store.registration(), classId: store.classId() })));
    },
  }),
);

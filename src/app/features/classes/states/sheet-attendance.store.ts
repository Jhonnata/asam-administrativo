import { HttpClient } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { Observable, tap } from 'rxjs';
import { apiErrorMessage } from '../../../core/api-error';
import { apiUrl } from '../../../core/api-url';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { Row, SheetAttendanceState } from '../models/sheet-attendance.models';

const INITIAL: SheetAttendanceState = { sheetId: '', rows: [], subscribers: [], loading: true, busy: false, notice: null, error: null, selected: new Set() };

/** Aprendizes de uma lista de presença: marcação, seleção, inclusão e remoção. */
export const SheetAttendanceStore = signalStore(
  withState<SheetAttendanceState>(INITIAL),
  withComputed(({ rows, subscribers, selected }) => ({
    missing: computed(() => {
      const inside = new Set(rows().map(row => row['apprentice']['id']));
      return subscribers().filter(option => !inside.has(option.id));
    }),
    totals: computed(() => ({ all: rows().length, present: rows().filter(row => row['present'] === true).length, absent: rows().filter(row => row['present'] === false).length })),
    allSelected: computed(() => rows().length > 0 && rows().every(row => selected().has(row['apprentice']['id']))),
    /** Linhas da grade: o aprendiz achatado (`id`) e a presença em dois interruptores (Presente / Ausente). */
    gridRows: computed(() => rows().map(row => ({ ...row, id: row['apprentice']['id'], name: row['apprentice']['name'], is_present: row['present'] === true, is_absent: row['present'] === false }))),
  })),
  withMethods((store, api = inject(ApiResource), http = inject(HttpClient)) => {
    const path = () => `attendance-sheets/${store.sheetId()}/subscribers`;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const load = async (): Promise<void> => {
      patchState(store, { loading: true });
      try {
        patchState(store, { rows: await api.get<Row[]>(path()) });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      } finally {
        patchState(store, { loading: false });
      }
    };

    const write = async (action: () => Promise<unknown>, notice: string): Promise<boolean> => {
      patchState(store, { error: null, notice: null, busy: true });
      try {
        await action();
        patchState(store, { notice });
        await load();
        return true;
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
        return false;
      } finally {
        patchState(store, { busy: false });
      }
    };

    return {
      load,
      setNotice: (notice: string): void => patchState(store, { notice }),
      setError: (error: string): void => patchState(store, { error }),
      clearSelection: (): void => patchState(store, { selected: new Set<number>() }),

      toggle(id: number): void {
        const selected = new Set(store.selected());
        if (selected.has(id)) selected.delete(id); else selected.add(id);
        patchState(store, { selected });
      },

      toggleAll(): void {
        const every = store.allSelected();
        const selected = new Set(store.selected());
        for (const row of store.rows()) {
          const id = row['apprentice']['id'] as number;
          if (every) selected.delete(id); else selected.add(id);
        }
        patchState(store, { selected });
      },

      async init(sheetId: PublicId, classId: PublicId): Promise<void> {
        patchState(store, { sheetId });
        await load();
        try {
          const rows = await api.get<Row[]>(`classes/${classId}/subscribers`, { all: 1 });
          patchState(store, { subscribers: rows.map(row => ({ id: row['apprentice']['id'], text: `${row['apprentice']['name']}${row['apprentice']['cpf'] ? ' · ' + row['apprentice']['cpf'] : ''}` })) });
        } catch { /* a lista continua utilizável sem a busca de inscritos */ }
      },

      /** `present` nulo limpa a marcação. */
      mark: (ids: unknown[], present: boolean | null, notice: string) => write(() => api.patch(path(), { apprentice_ids: ids, present }), notice),
      add: (ids: unknown[]) => write(() => api.create(path(), { apprentice_ids: ids }), 'Aprendiz(es) adicionado(s) à lista.'),
      remove: (apprentice: PublicId) => write(() => api.remove(path(), apprentice), 'Aprendiz removido da lista.'),

      /**
       * Gravação de uma célula. Depois de um interruptor a lista é recarregada, porque ligar um desliga o outro.
       */
      persist(apprentice: unknown, field: string, body: Record<string, unknown>, done: () => void): Observable<unknown> {
        return http.patch(apiUrl(`${path()}/${apprentice}`), body).pipe(tap({
          next: () => {
            done();
            if (!field.startsWith('is_')) return;
            clearTimeout(timer);
            timer = setTimeout(() => void load(), 400);
          },
          error: (error: unknown) => patchState(store, { error: apiErrorMessage(error) }),
        }));
      },
    };
  }),
);

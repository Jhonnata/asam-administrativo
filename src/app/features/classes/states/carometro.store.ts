import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { CarometroState, Row } from '../models/class-carometro-tab.models';

/** Aprendizes do carômetro (da turma ou de uma lista de presença), com busca e paginação. */
export const CarometroStore = signalStore(
  withState<CarometroState>({ people: [], loading: true, error: null, term: '', size: 12, page: 1 }),
  withComputed(({ people, term }) => ({
    filtered: computed(() => {
      const wanted = term().trim().toLowerCase();
      return wanted ? people().filter(person => `${person['apprentice']['name']} ${person['apprentice']['cpf'] ?? ''} ${person['apprentice']['email'] ?? ''}`.toLowerCase().includes(wanted)) : people();
    }),
  })),
  withComputed(({ filtered, size }) => ({
    pages: computed(() => (size() ? Math.max(1, Math.ceil(filtered().length / size())) : 1)),
  })),
  withComputed(({ filtered, size, page, pages }) => ({
    visible: computed(() => {
      if (!size()) return filtered();
      const current = Math.min(page(), pages());
      return filtered().slice((current - 1) * size(), current * size());
    }),
  })),
  withMethods((store, api = inject(ApiResource)) => ({
    search: (term: string): void => patchState(store, { term, page: 1 }),
    resize: (size: number): void => patchState(store, { size, page: 1 }),
    goTo: (page: number): void => patchState(store, { page }),

    async load(classId: string, sheet: PublicId | null): Promise<void> {
      patchState(store, { loading: true, error: null });
      try {
        const rows = sheet ? await api.get<Row[]>(`attendance-sheets/${sheet}/subscribers`) : await api.get<Row[]>(`classes/${classId}/subscribers`, { all: 1 });
        patchState(store, { people: sheet ? rows : rows.filter(row => !row['concluded']) });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      } finally {
        patchState(store, { loading: false });
      }
    },
  })),
);

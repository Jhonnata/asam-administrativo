import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '@core/models/api-error';
import { AuthStore } from '@core/services/auth.store';
import { PublicId } from '@core/utils/public-id';
import { ApiResource } from '@shared/services/api-resource';
import { GameRoute, GameState, RankingEntry, RouteValue, StageValue } from '../models/games.models';

const INITIAL: GameState = { id: '', name: '', routes: [], ranking: [], quizzes: [], canvases: [], loading: true, saving: false, formError: null, notice: null, error: null };

/** Um jogo: trilhas com os seus portos e o ranking. */
export const GameStore = signalStore(
  withState<GameState>(INITIAL),
  withComputed((_, auth = inject(AuthStore)) => ({
    canEdit: computed(() => auth.can()('assessments', 'update')),
  })),
  withMethods((store, api = inject(ApiResource)) => {
    const reload = async (): Promise<void> => {
      try {
        const [routes, ranking] = await Promise.all([
          api.get<GameRoute[]>(`games/${store.id()}/routes`),
          api.get<RankingEntry[]>(`games/${store.id()}/ranking`),
        ]);
        patchState(store, { routes, ranking, loading: false });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error), loading: false });
      }
    };

    /** Grava, avisa e relê; o erro fica no formulário. */
    const save = async (action: () => Promise<unknown>, notice: string): Promise<boolean> => {
      patchState(store, { saving: true, formError: null, error: null });
      try {
        await action();
        patchState(store, { saving: false, notice });
        setTimeout(() => patchState(store, { notice: null }), 4000);
        await reload();
        return true;
      } catch (error: unknown) {
        patchState(store, { saving: false, formError: apiErrorMessage(error) });
        return false;
      }
    };

    /** Remoção não tem formulário: o erro aparece na tela. */
    const remove = async (action: () => Promise<unknown>, notice: string): Promise<void> => {
      if (!(await save(action, notice))) patchState(store, state => ({ error: state.formError }));
    };

    const options = async (resource: string) => (await api.get<{ id: PublicId; name: string }[]>(resource, { per_page: 100 })).map(item => ({ id: item.id, text: item.name }));

    return {
      async load(id: string): Promise<void> {
        patchState(store, { id });
        try {
          const game = await api.get<{ name: string }>(`games/${id}`);
          patchState(store, { name: game.name });
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error), loading: false });
          return;
        }
        await reload();
      },

      /** Quizzes e canvas que um porto pode usar: só buscados quando o formulário abre. */
      async loadContents(): Promise<void> {
        patchState(store, { formError: null, saving: false });
        if (store.quizzes().length || store.canvases().length) return;
        try {
          const [quizzes, canvases] = await Promise.all([options('quizzes'), options('canvas')]);
          patchState(store, { quizzes, canvases });
        } catch (error: unknown) {
          patchState(store, { formError: apiErrorMessage(error) });
        }
      },

      clearFormError(): void {
        patchState(store, { formError: null, saving: false });
      },

      saveRoute(route: PublicId | null, value: RouteValue): Promise<boolean> {
        const body = { name: value.name.trim(), description: value.description.trim() || null, published: value.published, activated: value.activated, ...(value.timeout ? { timeout: value.timeout } : {}) };
        return save(() => route === null ? api.create(`games/${store.id()}/routes`, body) : api.patch(`games/${store.id()}/routes/${route}`, body),
          route === null ? 'Trilha cadastrada.' : 'Trilha atualizada.');
      },

      removeRoute: (route: PublicId) => remove(() => api.remove(`games/${store.id()}/routes`, route), 'Trilha removida.'),

      saveStage(route: PublicId, stage: PublicId | null, value: StageValue): Promise<boolean> {
        const body = {
          route_id: route, name: value.name.trim(), order: value.order, description: value.description.trim() || null,
          history: value.history.trim() || null, help: value.help.trim() || null, published: value.published, activated: value.activated,
          ...(value.style ? { style: value.style } : {}),
          quiz_id: value.style === 'quiz' ? value.quizId : null,
          canvas_id: value.style === 'canvas' ? value.canvasId : null,
        };
        return save(() => stage === null ? api.create(`games/${store.id()}/stages`, body) : api.patch(`games/${store.id()}/stages/${stage}`, body),
          stage === null ? 'Porto cadastrado.' : 'Porto atualizado.');
      },

      removeStage: (stage: PublicId) => remove(() => api.remove(`games/${store.id()}/stages`, stage), 'Porto removido.'),
    };
  }),
);

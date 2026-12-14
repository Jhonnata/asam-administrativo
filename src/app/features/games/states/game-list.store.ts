import { computed, inject } from '@angular/core';
import { signalStore, withComputed, withMethods, withState, patchState } from '@ngrx/signals';
import { PublicId } from '@core/utils/public-id';
import { AuthStore } from '@core/services/auth.store';
import { withRecords } from '@shared/records/with-records';
import { exportTable, statusQuery } from '@shared/records/records.utils';
import { ExportFormat } from '@shared/records/records.models';
import { ApiResource } from '@shared/services/api-resource';
import { withForm } from '@shared/states/with-form';
import { QueryValue } from '@shared/grid/utils/v2-table';
import { gameListColumns } from '../configs/game-list.configs';
import { GameItem, GameItemBody, GameItemPermissions } from '../models/game-list.models';
import { shortDate } from '@core/utils/format';
const RESOURCE = 'games';

/** Estado da tela Jogos: lista, filtros, formulário, exclusão e exportação. */
export const GameItemStore = signalStore(
  withRecords(),
  withForm(),
  withState<{ filters: Record<string, string | number> }>({ filters: {} }),
  withComputed((state, auth = inject(AuthStore)) => {
    const permissions = computed<GameItemPermissions>(() => ({
      create: auth.can()('assessments', 'create'),
      update: auth.can()('assessments', 'update'),
      delete: auth.can()('assessments', 'delete'),
    }));
    return {
      permissions,
      columns: computed(() => gameListColumns(permissions().update && state.status() !== 'deleted')),
    };
  }),
  withMethods((store, api = inject(ApiResource)) => {
    const query = (): Record<string, QueryValue> => ({ ...statusQuery(store.status()), ...store.filters() });
    return {
      query,

      setFilter(key: string, value: string | number | null): void {
        const filters = { ...store.filters() };
        if (value === null || value === 'all') delete filters[key]; else filters[key] = value;
        patchState(store, { filters });
      },

      /** Cria ou atualiza; devolve `false` quando a API recusa (os erros ficam em `form`). */
      async save(record: GameItem | null, body: GameItemBody): Promise<boolean> {
        const saved = await store.submit(() => record ? api.update(RESOURCE, record.id, body) : api.create(RESOURCE, body));
        if (saved) store.changed(record ? 'Registro atualizado.' : 'Registro criado.');
        return saved;
      },

      removeRecord: (id: PublicId) => store.remove(RESOURCE, id),
      restoreRecord: (id: PublicId) => store.restore(RESOURCE, id),

      exportAll: (format: ExportFormat) => store.export<GameItem>(format, RESOURCE, query(), rows => exportTable('Jogos', [
        ['Jogo', row => row.name],
        ['Estilo', row => row.style],
        ['Pontos', row => row.score ?? ''],
        ['Situação da publicação', row => row.published ? 'Publicado' : 'Rascunho'],
        ['Criado em', row => row.created_at ? shortDate(row.created_at) : ''],
      ], rows)),
    };
  }),
);

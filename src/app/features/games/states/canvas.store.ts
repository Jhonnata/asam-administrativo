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
import { canvasColumns } from '../configs/canvas.configs';
import { CanvasItem, CanvasItemBody, CanvasItemPermissions } from '../models/canvas.models';
import { shortDate } from '@core/utils/format';
const RESOURCE = 'canvas';

/** Estado da tela Canvas: lista, filtros, formulário, exclusão e exportação. */
export const CanvasItemStore = signalStore(
  withRecords(),
  withForm(),
  withState<{ filters: Record<string, string | number> }>({ filters: {} }),
  withComputed((state, auth = inject(AuthStore)) => {
    const permissions = computed<CanvasItemPermissions>(() => ({
      create: auth.can()('assessments', 'create'),
      update: auth.can()('assessments', 'update'),
      delete: auth.can()('assessments', 'delete'),
    }));
    return {
      permissions,
      columns: computed(() => canvasColumns(permissions().update && state.status() !== 'deleted')),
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
      async save(record: CanvasItem | null, body: CanvasItemBody): Promise<boolean> {
        const saved = await store.submit(() => record ? api.update(RESOURCE, record.id, body) : api.create(RESOURCE, body));
        if (saved) store.changed(record ? 'Registro atualizado.' : 'Registro criado.');
        return saved;
      },

      removeRecord: (id: PublicId) => store.remove(RESOURCE, id),
      restoreRecord: (id: PublicId) => store.restore(RESOURCE, id),

      exportAll: (format: ExportFormat) => store.export<CanvasItem>(format, RESOURCE, query(), rows => exportTable('Canvas', [
        ['Canvas', row => row.name],
        ['Pontos', row => row.score ?? ''],
        ['Situação da publicação', row => row.published ? 'Publicado' : 'Rascunho'],
        ['Criado em', row => row.created_at ? shortDate(row.created_at) : ''],
      ], rows)),
    };
  }),
);

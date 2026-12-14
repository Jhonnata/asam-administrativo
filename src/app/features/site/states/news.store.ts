import { computed, inject } from '@angular/core';
import { signalStore, withComputed, withMethods } from '@ngrx/signals';
import { PublicId } from '@core/utils/public-id';
import { AuthStore } from '@core/services/auth.store';
import { withRecords } from '@shared/records/with-records';
import { exportTable, statusQuery } from '@shared/records/records.utils';
import { ExportFormat } from '@shared/records/records.models';
import { ApiResource } from '@shared/services/api-resource';
import { withForm } from '@shared/states/with-form';
import { QueryValue } from '@shared/grid/utils/v2-table';
import { newsColumns } from '../configs/news.configs';
import { News, NewsBody, NewsPermissions } from '../models/news.models';
import { shortDate } from '@core/utils/format';
const RESOURCE = 'news';

/** Estado da tela Notícias: lista, filtros, formulário, exclusão e exportação. */
export const NewsStore = signalStore(
  withRecords(),
  withForm(),
  withComputed((state, auth = inject(AuthStore)) => {
    const permissions = computed<NewsPermissions>(() => ({
      create: auth.can()('site', 'create'),
      update: auth.can()('site', 'update'),
      delete: auth.can()('site', 'delete'),
    }));
    return {
      permissions,
      columns: computed(() => newsColumns(permissions().update && state.status() !== 'deleted')),
    };
  }),
  withMethods((store, api = inject(ApiResource)) => {
    const query = (): Record<string, QueryValue> => ({ ...statusQuery(store.status(), 'activated') });
    return {
      query,

      /** Cria ou atualiza; devolve `false` quando a API recusa (os erros ficam em `form`). */
      async save(record: News | null, body: NewsBody): Promise<boolean> {
        const saved = await store.submit(() => record ? api.update(RESOURCE, record.id, body) : api.create(RESOURCE, body));
        if (saved) store.changed(record ? 'Registro atualizado.' : 'Registro criado.');
        return saved;
      },

      removeRecord: (id: PublicId) => store.remove(RESOURCE, id),
      restoreRecord: (id: PublicId) => store.restore(RESOURCE, id),

      exportAll: (format: ExportFormat) => store.export<News>(format, RESOURCE, query(), rows => exportTable('Notícias', [
        ['Notícia', row => row.title],
        ['Endereço', row => row.slug ?? ''],
        ['Autor', row => row.created_by ?? ''],
        ['Criado em', row => row.created_at ? shortDate(row.created_at) : ''],
      ], rows)),
    };
  }),
);

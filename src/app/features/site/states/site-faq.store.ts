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
import { siteFaqColumns } from '../configs/site-faq.configs';
import { SiteFaq, SiteFaqBody, SiteFaqPermissions } from '../models/site-faq.models';

const RESOURCE = 'site/faqs';

/** Estado da tela Perguntas frequentes: lista, filtros, formulário, exclusão e exportação. */
export const SiteFaqStore = signalStore(
  withRecords(),
  withForm(),
  withState<{ filters: Record<string, string | number> }>({ filters: {} }),
  withComputed((state, auth = inject(AuthStore)) => {
    const permissions = computed<SiteFaqPermissions>(() => ({
      create: auth.can()('site', 'create'),
      update: auth.can()('site', 'update'),
      delete: auth.can()('site', 'delete'),
    }));
    return {
      permissions,
      columns: computed(() => siteFaqColumns(permissions().update && state.status() !== 'deleted')),
    };
  }),
  withMethods((store, api = inject(ApiResource)) => {
    const query = (): Record<string, QueryValue> => ({ ...statusQuery(store.status(), 'activated'), ...store.filters() });
    return {
      query,

      setFilter(key: string, value: string | number | null): void {
        const filters = { ...store.filters() };
        if (value === null || value === 'all') delete filters[key]; else filters[key] = value;
        patchState(store, { filters });
      },

      /** Cria ou atualiza; devolve `false` quando a API recusa (os erros ficam em `form`). */
      async save(record: SiteFaq | null, body: SiteFaqBody): Promise<boolean> {
        const saved = await store.submit(() => record ? api.update(RESOURCE, record.id, body) : api.create(RESOURCE, body));
        if (saved) store.changed(record ? 'Registro atualizado.' : 'Registro criado.');
        return saved;
      },

      removeRecord: (id: PublicId) => store.remove(RESOURCE, id),
      restoreRecord: (id: PublicId) => store.restore(RESOURCE, id),

      exportAll: (format: ExportFormat) => store.export<SiteFaq>(format, RESOURCE, query(), rows => exportTable('Perguntas frequentes', [
        ['Ordem', row => row.order ?? ''],
        ['Categoria', row => row.category],
        ['Pergunta', row => row.question],
        ['Na página inicial', row => Boolean(row.show_home)],
      ], rows)),
    };
  }),
);

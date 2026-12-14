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
import { siteMenuItemColumns } from '../configs/site-menu-item.configs';
import { SiteMenuItem, SiteMenuItemBody, SiteMenuItemPermissions } from '../models/site-menu-item.models';

const RESOURCE = 'site/menu';

/** Estado da tela Menu do site: lista, filtros, formulário, exclusão e exportação. */
export const SiteMenuItemStore = signalStore(
  withRecords(),
  withForm(),
  withComputed((state, auth = inject(AuthStore)) => {
    const permissions = computed<SiteMenuItemPermissions>(() => ({
      create: auth.can()('site', 'create'),
      update: auth.can()('site', 'update'),
      delete: auth.can()('site', 'delete'),
    }));
    return {
      permissions,
      columns: computed(() => siteMenuItemColumns(permissions().update && state.status() !== 'deleted')),
    };
  }),
  withMethods((store, api = inject(ApiResource)) => {
    const query = (): Record<string, QueryValue> => ({ ...statusQuery(store.status(), 'activated') });
    return {
      query,

      /** Itens que podem ser o pai; sem resposta o campo fica vazio. */
      async parents(): Promise<{ id: string | number; text: string }[]> {
        try {
          return (await api.all<SiteMenuItem>(RESOURCE)).map(item => ({ id: item.id, text: item.title }));
        } catch {
          return [];
        }
      },

      /** Cria ou atualiza; devolve `false` quando a API recusa (os erros ficam em `form`). */
      async save(record: SiteMenuItem | null, body: SiteMenuItemBody): Promise<boolean> {
        const saved = await store.submit(() => record ? api.update(RESOURCE, record.id, body) : api.create(RESOURCE, body));
        if (saved) store.changed(record ? 'Registro atualizado.' : 'Registro criado.');
        return saved;
      },

      removeRecord: (id: PublicId) => store.remove(RESOURCE, id),
      restoreRecord: (id: PublicId) => store.restore(RESOURCE, id),

      exportAll: (format: ExportFormat) => store.export<SiteMenuItem>(format, RESOURCE, query(), rows => exportTable('Menu do site', [
        ['Ordem', row => row.order ?? ''],
        ['Item', row => row.title],
        ['Link', row => row.router_link ?? ''],
        ['Item pai', row => row.parent ?? ''],
      ], rows)),
    };
  }),
);

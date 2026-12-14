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
import { siteTestimonialColumns } from '../configs/site-testimonial.configs';
import { SiteTestimonial, SiteTestimonialBody, SiteTestimonialPermissions } from '../models/site-testimonial.models';
import { plainText } from '@shared/records/records.utils';
const RESOURCE = 'site/testimonials';

/** Estado da tela Depoimentos: lista, filtros, formulário, exclusão e exportação. */
export const SiteTestimonialStore = signalStore(
  withRecords(),
  withForm(),
  withComputed((state, auth = inject(AuthStore)) => {
    const permissions = computed<SiteTestimonialPermissions>(() => ({
      create: auth.can()('site', 'create'),
      update: auth.can()('site', 'update'),
      delete: auth.can()('site', 'delete'),
    }));
    return {
      permissions,
      columns: computed(() => siteTestimonialColumns(permissions().update && state.status() !== 'deleted')),
    };
  }),
  withMethods((store, api = inject(ApiResource)) => {
    const query = (): Record<string, QueryValue> => ({ ...statusQuery(store.status(), 'activated') });
    return {
      query,

      /** Cria ou atualiza; devolve `false` quando a API recusa (os erros ficam em `form`). */
      async save(record: SiteTestimonial | null, body: SiteTestimonialBody): Promise<boolean> {
        const saved = await store.submit(() => record ? api.update(RESOURCE, record.id, body) : api.create(RESOURCE, body));
        if (saved) store.changed(record ? 'Registro atualizado.' : 'Registro criado.');
        return saved;
      },

      removeRecord: (id: PublicId) => store.remove(RESOURCE, id),
      restoreRecord: (id: PublicId) => store.restore(RESOURCE, id),

      exportAll: (format: ExportFormat) => store.export<SiteTestimonial>(format, RESOURCE, query(), rows => exportTable('Depoimentos', [
        ['Ordem', row => row.order ?? ''],
        ['Autor', row => row.name ?? ''],
        ['Depoimento', row => plainText(row.text)],
        ['Nota', row => row.rate ?? ''],
        ['No site', row => Boolean(row.show_site)],
      ], rows)),
    };
  }),
);

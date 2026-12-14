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
import { classificationColumns } from '../configs/classification.configs';
import { Classification, ClassificationBody, ClassificationPermissions } from '../models/classification.models';
import { shortDate } from '@core/utils/format';
const RESOURCE = 'classifications';

/** Estado da tela Classificações: lista, filtros, formulário, exclusão e exportação. */
export const ClassificationStore = signalStore(
  withRecords(),
  withForm(),
  withComputed((state, auth = inject(AuthStore)) => {
    const permissions = computed<ClassificationPermissions>(() => ({
      create: auth.can()('courses', 'create'),
      update: auth.can()('courses', 'update'),
      delete: auth.can()('courses', 'delete'),
    }));
    return {
      permissions,
      columns: computed(() => classificationColumns(permissions().update && state.status() !== 'deleted')),
    };
  }),
  withMethods((store, api = inject(ApiResource)) => {
    const query = (): Record<string, QueryValue> => ({ ...statusQuery(store.status()) });
    return {
      query,

      /** Cria ou atualiza; devolve `false` quando a API recusa (os erros ficam em `form`). */
      async save(record: Classification | null, body: ClassificationBody): Promise<boolean> {
        const saved = await store.submit(() => record ? api.update(RESOURCE, record.id, body) : api.create(RESOURCE, body));
        if (saved) store.changed(record ? 'Registro atualizado.' : 'Registro criado.');
        return saved;
      },

      removeRecord: (id: PublicId) => store.remove(RESOURCE, id),
      restoreRecord: (id: PublicId) => store.restore(RESOURCE, id),

      exportAll: (format: ExportFormat) => store.export<Classification>(format, RESOURCE, query(), rows => exportTable('Classificações', [
        ['Classificação', row => row.name],
        ['Código', row => row.abbreviation],
        ['Descrição', row => row.description ?? ''],
        ['Criado em', row => row.created_at ? shortDate(row.created_at) : ''],
      ], rows)),
    };
  }),
);

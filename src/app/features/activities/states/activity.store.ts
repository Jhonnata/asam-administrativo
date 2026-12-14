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
import { activityColumns } from '../configs/activity.configs';
import { Activity, ActivityBody, ActivityPermissions } from '../models/activity.models';
import { shortDate } from '@core/utils/format';
import { plainText } from '@shared/records/records.utils';
const RESOURCE = 'subjects';

/** Estado da tela Atividades socioeducativas: lista, filtros, formulário, exclusão e exportação. */
export const ActivityStore = signalStore(
  withRecords(),
  withForm(),
  withComputed((state, auth = inject(AuthStore)) => {
    const permissions = computed<ActivityPermissions>(() => ({
      create: auth.can()('courses', 'create'),
      update: auth.can()('courses', 'update'),
      delete: auth.can()('courses', 'delete'),
    }));
    return {
      permissions,
      columns: computed(() => activityColumns(permissions().update && state.status() !== 'deleted')),
    };
  }),
  withMethods((store, api = inject(ApiResource)) => {
    const query = (): Record<string, QueryValue> => ({ ...statusQuery(store.status()) });
    return {
      query,

      /** Cria ou atualiza; devolve `false` quando a API recusa (os erros ficam em `form`). */
      async save(record: Activity | null, body: ActivityBody): Promise<boolean> {
        const saved = await store.submit(() => record ? api.update(RESOURCE, record.id, body) : api.create(RESOURCE, body));
        if (saved) store.changed(record ? 'Registro atualizado.' : 'Registro criado.');
        return saved;
      },

      removeRecord: (id: PublicId) => store.remove(RESOURCE, id),
      restoreRecord: (id: PublicId) => store.restore(RESOURCE, id),

      exportAll: (format: ExportFormat) => store.export<Activity>(format, RESOURCE, query(), rows => exportTable('Atividades socioeducativas', [
        ['Nome', row => row.name],
        ['Descrição', row => plainText(row.description)],
        ['Criado em', row => row.created_at ? shortDate(row.created_at) : ''],
      ], rows)),
    };
  }),
);

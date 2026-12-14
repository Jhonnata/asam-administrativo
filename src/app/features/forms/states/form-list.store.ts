import { computed, inject } from '@angular/core';
import { signalStore, withComputed, withMethods, withState, patchState } from '@ngrx/signals';
import { PublicId } from '@core/utils/public-id';
import { AuthStore } from '@core/services/auth.store';
import { withRecords } from '@shared/records/with-records';
import { exportTable, statusQuery } from '@shared/records/records.utils';
import { ExportFormat } from '@shared/records/records.models';
import { ApiResource } from '@shared/services/api-resource';
import { QueryValue } from '@shared/grid/utils/v2-table';
import { formListColumns } from '../configs/form-list.configs';
import { FormItem, FormItemPermissions } from '../models/form-list.models';
import { shortDate } from '@core/utils/format';
import { FORM_STATUS } from '../configs/form-list.configs';
const RESOURCE = 'forms';

/** Estado da tela Formulários: lista, filtros, formulário, exclusão e exportação. */
export const FormItemStore = signalStore(
  withRecords(),
  withState<{ filters: Record<string, string | number> }>({ filters: {} }),
  withComputed((state, auth = inject(AuthStore)) => {
    const permissions = computed<FormItemPermissions>(() => ({
      create: auth.can()('documents', 'create'),
      update: auth.can()('documents', 'update'),
      delete: auth.can()('documents', 'delete'),
    }));
    return {
      permissions,
      columns: computed(() => formListColumns()),
    };
  }),
  withMethods((store, api = inject(ApiResource)) => {
    const query = (): Record<string, QueryValue> => ({ ...{}, ...store.filters() });
    return {
      query,

      setFilter(key: string, value: string | number | null): void {
        const filters = { ...store.filters() };
        if (value === null || value === 'all') delete filters[key]; else filters[key] = value;
        patchState(store, { filters });
      },


      /** Operação de uma linha (publicar, arquivar, executar...). */
      action: (path: string, done: string) => store.run(() => api.create(path, {}), done),

      removeRecord: (id: PublicId) => store.remove(RESOURCE, id),
      restoreRecord: (id: PublicId) => store.restore(RESOURCE, id),

      exportAll: (format: ExportFormat) => store.export<FormItem>(format, RESOURCE, query(), rows => exportTable('Formulários', [
        ['Formulário', row => row.name],
        ['Situação', row => FORM_STATUS[row.status]?.label ?? row.status],
        ['Versão', row => row.version],
        ['Exige aprovação', row => Boolean(row.requires_approval)],
        ['Atualizado em', row => row.updated_at ? shortDate(row.updated_at, true) : ''],
      ], rows, false)),
    };
  }),
);

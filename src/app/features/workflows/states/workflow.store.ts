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
import { workflowColumns } from '../configs/workflow.configs';
import { Workflow, WorkflowBody, WorkflowPermissions } from '../models/workflow.models';
import { shortDate } from '@core/utils/format';
import { WORKFLOW_STATUS } from '../configs/workflow.configs';
const RESOURCE = 'workflows';

/** Estado da tela Fluxos de trabalho: lista, filtros, formulário, exclusão e exportação. */
export const WorkflowStore = signalStore(
  withRecords(),
  withForm(),
  withState<{ filters: Record<string, string | number> }>({ filters: {} }),
  withComputed((state, auth = inject(AuthStore)) => {
    const permissions = computed<WorkflowPermissions>(() => ({
      create: auth.can()('workflows', 'create'),
      update: auth.can()('workflows', 'update'),
      delete: auth.can()('workflows', 'delete'),
    }));
    return {
      permissions,
      columns: computed(() => workflowColumns()),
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

      /** Cria ou atualiza; devolve `false` quando a API recusa (os erros ficam em `form`). */
      async save(record: Workflow | null, body: WorkflowBody): Promise<boolean> {
        const saved = await store.submit(() => record ? api.update(RESOURCE, record.id, body) : api.create(RESOURCE, body));
        if (saved) store.changed(record ? 'Registro atualizado.' : 'Registro criado.');
        return saved;
      },

      /** Roda o fluxo na hora para os aprendizes acompanhados. */
      execute: (id: PublicId) => store.run(() => api.create(`${RESOURCE}/${id}/run`, {}), 'Execução do fluxo solicitada.'),

      removeRecord: (id: PublicId) => store.remove(RESOURCE, id),
      restoreRecord: (id: PublicId) => store.restore(RESOURCE, id),

      exportAll: (format: ExportFormat) => store.export<Workflow>(format, RESOURCE, query(), rows => exportTable('Fluxos de trabalho', [
        ['Fluxo', row => row.name],
        ['Situação', row => WORKFLOW_STATUS[row.status]?.label ?? row.status],
        ['Etapas', row => row.nodes],
        ['Aprendizes', row => row.tracked_apprentices],
        ['Atualizado em', row => row.updated_at ? shortDate(row.updated_at, true) : ''],
      ], rows, false)),
    };
  }),
);

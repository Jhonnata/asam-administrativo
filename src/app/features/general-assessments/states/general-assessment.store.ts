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
import { generalAssessmentColumns } from '../configs/general-assessment.configs';
import { GeneralAssessment, GeneralAssessmentBody, GeneralAssessmentPermissions } from '../models/general-assessment.models';
import { shortDate } from '@core/utils/format';
const RESOURCE = 'assessments';

/** Estado da tela Avaliações gerais: lista, filtros, formulário, exclusão e exportação. */
export const GeneralAssessmentStore = signalStore(
  withRecords(),
  withForm(),
  withComputed((state, auth = inject(AuthStore)) => {
    const permissions = computed<GeneralAssessmentPermissions>(() => ({
      create: auth.can()('assessments', 'create'),
      update: auth.can()('assessments', 'update'),
      delete: auth.can()('assessments', 'delete'),
    }));
    return {
      permissions,
      columns: computed(() => generalAssessmentColumns(permissions().update && state.status() !== 'deleted')),
    };
  }),
  withMethods((store, api = inject(ApiResource)) => {
    const query = (): Record<string, QueryValue> => ({ ...statusQuery(store.status()) });
    return {
      query,

      /** Cria ou atualiza; devolve `false` quando a API recusa (os erros ficam em `form`). */
      async save(record: GeneralAssessment | null, body: GeneralAssessmentBody): Promise<boolean> {
        const saved = await store.submit(() => record ? api.update(RESOURCE, record.id, body) : api.create(RESOURCE, body));
        if (saved) store.changed(record ? 'Registro atualizado.' : 'Registro criado.');
        return saved;
      },

      removeRecord: (id: PublicId) => store.remove(RESOURCE, id),
      restoreRecord: (id: PublicId) => store.restore(RESOURCE, id),

      exportAll: (format: ExportFormat) => store.export<GeneralAssessment>(format, RESOURCE, query(), rows => exportTable('Avaliações gerais', [
        ['Avaliação', row => row.name],
        ['Múltipla escolha', row => Boolean(row.multiple_choice)],
        ['Publicada', row => Boolean(row.published)],
        ['Nota', row => row.grade ?? ''],
        ['Criado em', row => row.created_at ? shortDate(row.created_at) : ''],
      ], rows)),
    };
  }),
);

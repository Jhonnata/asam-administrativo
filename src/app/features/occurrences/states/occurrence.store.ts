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
import { occurrenceColumns } from '../configs/occurrence.configs';
import { Occurrence, OccurrenceBody, OccurrencePermissions } from '../models/occurrence.models';
import { shortDate } from '@core/utils/format';
import { plainText } from '@shared/records/records.utils';
const RESOURCE = 'occurrences';

/** Estado da tela Ocorrências: lista, filtros, formulário, exclusão e exportação. */
export const OccurrenceStore = signalStore(
  withRecords(),
  withForm(),
  withState<{ filters: Record<string, string | number> }>({ filters: {} }),
  withComputed((state, auth = inject(AuthStore)) => {
    const permissions = computed<OccurrencePermissions>(() => ({
      create: auth.can()('apprentices', 'create'),
      update: auth.can()('apprentices', 'update'),
      delete: auth.can()('apprentices', 'delete'),
    }));
    return {
      permissions,
      columns: computed(() => occurrenceColumns()),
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
      async save(record: Occurrence | null, body: OccurrenceBody): Promise<boolean> {
        const saved = await store.submit(() => record ? api.update(RESOURCE, record.id, body) : api.create(RESOURCE, body));
        if (saved) store.changed(record ? 'Registro atualizado.' : 'Registro criado.');
        return saved;
      },

      removeRecord: (id: PublicId) => store.remove(RESOURCE, id),
      restoreRecord: (id: PublicId) => store.restore(RESOURCE, id),

      exportAll: (format: ExportFormat) => store.export<Occurrence>(format, RESOURCE, query(), rows => exportTable('Ocorrências', [
        ['Registrada em', row => row.created_at ? shortDate(row.created_at, true) : ''],
        ['Aprendiz', row => row.apprentice_name ?? ''],
        ['Turma', row => row.class_name ?? ''],
        ['Disciplina', row => row.subject_name ?? ''],
        ['Pendências', row => (row.pendencies ?? []).join(', ')],
        ['Observação', row => plainText(row.note)],
      ], rows, false)),
    };
  }),
);

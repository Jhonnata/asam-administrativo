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
import { lessonColumns } from '../configs/lesson.configs';
import { Lesson, LessonBody, LessonPermissions } from '../models/lesson.models';
import { shortDate } from '@core/utils/format';
import { plainText } from '@shared/records/records.utils';
const RESOURCE = 'lessons';

/** Estado da tela Temas: lista, filtros, formulário, exclusão e exportação. */
export const LessonStore = signalStore(
  withRecords(),
  withForm(),
  withComputed((state, auth = inject(AuthStore)) => {
    const permissions = computed<LessonPermissions>(() => ({
      create: auth.can()('courses', 'create'),
      update: auth.can()('courses', 'update'),
      delete: auth.can()('courses', 'delete'),
    }));
    return {
      permissions,
      columns: computed(() => lessonColumns(permissions().update && state.status() !== 'deleted')),
    };
  }),
  withMethods((store, api = inject(ApiResource)) => {
    const query = (): Record<string, QueryValue> => ({ ...statusQuery(store.status()) });
    return {
      query,

      /** Cria ou atualiza; devolve `false` quando a API recusa (os erros ficam em `form`). */
      async save(record: Lesson | null, body: LessonBody): Promise<boolean> {
        const saved = await store.submit(() => record ? api.update(RESOURCE, record.id, body) : api.create(RESOURCE, body));
        if (saved) store.changed(record ? 'Registro atualizado.' : 'Registro criado.');
        return saved;
      },

      removeRecord: (id: PublicId) => store.remove(RESOURCE, id),
      restoreRecord: (id: PublicId) => store.restore(RESOURCE, id),

      exportAll: (format: ExportFormat) => store.export<Lesson>(format, RESOURCE, query(), rows => exportTable('Temas', [
        ['Nome', row => row.name],
        ['Descrição', row => plainText(row.description)],
        ['Data Criação', row => row.created_at ? shortDate(row.created_at, true) : ''],
        ['Atualizado em', row => row.updated_at ? shortDate(row.updated_at, true) : ''],
        ['Alterado por', row => row.updated_by ?? ''],
      ], rows)),
    };
  }),
);

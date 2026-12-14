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
import { documentCategoryColumns } from '../configs/document-category.configs';
import { DocumentCategory, DocumentCategoryBody, DocumentCategoryPermissions } from '../models/document-category.models';

const RESOURCE = 'document-categories';

/** Estado da tela Categorias de documentos: lista, filtros, formulário, exclusão e exportação. */
export const DocumentCategoryStore = signalStore(
  withRecords(),
  withForm(),
  withComputed((state, auth = inject(AuthStore)) => {
    const permissions = computed<DocumentCategoryPermissions>(() => ({
      create: auth.can()('documents', 'create'),
      update: auth.can()('documents', 'update'),
      delete: auth.can()('documents', 'delete'),
    }));
    return {
      permissions,
      columns: computed(() => documentCategoryColumns(permissions().update && state.status() !== 'deleted')),
    };
  }),
  withMethods((store, api = inject(ApiResource)) => {
    const query = (): Record<string, QueryValue> => ({ ...statusQuery(store.status()) });
    return {
      query,

      /** Cria ou atualiza; devolve `false` quando a API recusa (os erros ficam em `form`). */
      async save(record: DocumentCategory | null, body: DocumentCategoryBody): Promise<boolean> {
        const saved = await store.submit(() => record ? api.update(RESOURCE, record.id, body) : api.create(RESOURCE, body));
        if (saved) store.changed(record ? 'Registro atualizado.' : 'Registro criado.');
        return saved;
      },

      removeRecord: (id: PublicId) => store.remove(RESOURCE, id),
      restoreRecord: (id: PublicId) => store.restore(RESOURCE, id),

      exportAll: (format: ExportFormat) => store.export<DocumentCategory>(format, RESOURCE, query(), rows => exportTable('Categorias de documentos', [
        ['Categoria', row => row.name],
        ['Aprendiz vê', row => Boolean(row.visible_to_apprentice)],
        ['Empresa vê', row => Boolean(row.visible_to_partner)],
      ], rows)),
    };
  }),
);

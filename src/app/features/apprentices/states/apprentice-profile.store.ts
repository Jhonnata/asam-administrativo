import { HttpClient } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom, Observable, tap } from 'rxjs';
import { apiErrorMessage } from '../../../core/api-error';
import { apiUrl } from '../../../core/api-url';
import { camelData, camelKeys, snakeKeys } from '../../../core/case';
import { IGridCellPersistRequest, IGridRow } from '../../../shared/components/grid-table';
import { DocItem, Person, ProfileState, RelationTab, Summary } from '../models/apprentice-profile.models';
import { date, isOn } from '../profile.utils';

const INITIAL: ProfileState = {
  apprenticeId: '', profile: null, loading: false, error: '', summary: null, relationError: '', documents: [], docsLoading: false, docsUploading: false,
  docsError: '', documentSearch: '', documentTypeFilter: '', docsLoaded: false, reloads: 0,
};

const UNAVAILABLE = 'Arquivo indisponível: ainda não foi importado para a nova API.';

function toDocItem(doc: Record<string, unknown>): DocItem {
  return {
    id: doc['id'] as number,
    name: String(doc['name'] ?? doc['originalName'] ?? 'Sem nome'),
    kind: 'file',
    size: typeof doc['size'] === 'number' ? `${Math.max(1, Math.round(Number(doc['size']) / 1024))} KB` : '',
    date: date(doc['createdAt']),
    url: String(doc['downloadUrl'] ?? ''),
    documentType: String((doc['category'] as { name?: string } | null)?.name ?? 'default'),
    contentType: String(doc['mimeType'] ?? ''),
  };
}

/** Perfil de um aprendiz: dados, resumo das abas, documentos e vínculos. */
export const ApprenticeProfileStore = signalStore(
  withState<ProfileState>(INITIAL),
  withComputed(state => ({
    filteredDocuments: computed(() => {
      const term = state.documentSearch().trim().toLocaleLowerCase('pt-BR');
      const type = state.documentTypeFilter();
      return state.documents().filter(doc => (!term || doc.name.toLocaleLowerCase('pt-BR').includes(term)) && (!type || (doc.documentType || 'default') === type));
    }),
  })),
  withMethods((store, http = inject(HttpClient)) => {
    const url = (path: string) => apiUrl(`apprentices/${store.apprenticeId()}${path}`);

    const loadSummary = async (): Promise<void> => {
      try {
        const body = await firstValueFrom(http.get<{ data: Summary }>(url('/overview')));
        const data = camelKeys<Summary>(body.data);
        patchState(store, { summary: { contracts: data.contracts ?? [], schools: data.schools ?? [], contacts: data.contacts ?? [] } });
      } catch {
        patchState(store, { summary: { contracts: [], schools: [], contacts: [] } });
      }
    };

    const loadDocuments = async (): Promise<void> => {
      patchState(store, { docsLoaded: true, docsLoading: true, docsError: '' });
      try {
        const body = await firstValueFrom(http.get<{ data: unknown[] }>(url('/documents'), { params: { per_page: 100 } }));
        patchState(store, { documents: camelKeys<Record<string, unknown>[]>(body.data ?? []).map(toDocItem) });
      } catch (error) {
        patchState(store, { docsError: apiErrorMessage(error, 'Não foi possível carregar os documentos.') });
      } finally {
        patchState(store, { docsLoading: false });
      }
    };

    /** Recarrega a tabela da aba e o resumo. */
    const afterChange = (): void => {
      patchState(store, ({ reloads }) => ({ reloads: reloads + 1 }));
      void loadSummary();
    };

    /** Endereço de um registro da aba na v2 (editar e remover). */
    const rowEndpoint = (tab: RelationTab, row: IGridRow): string => {
      const apprentice = store.apprenticeId();
      switch (tab) {
        case 'schools': return `apprentices/${apprentice}/schools/${row['schoolId']}`;
        case 'contacts': return `apprentices/${apprentice}/contacts/${row['id']}`;
        case 'contracts': return `contracts/${row['id']}`;
        case 'activities': return `complementary-activities/${row['id']}`;
        default: return `occurrences/${row['id']}`;
      }
    };

    return {
      loadDocuments,
      afterChange,
      setDocumentSearch: (documentSearch: string): void => patchState(store, { documentSearch }),
      setDocumentType: (documentTypeFilter: string): void => patchState(store, { documentTypeFilter }),
      unavailable: (): void => patchState(store, { docsError: UNAVAILABLE }),

      async load(apprenticeId: string): Promise<void> {
        patchState(store, { apprenticeId, loading: true });
        void loadSummary();
        try {
          // o detalhe não traz as turmas: vêm de apprentices/{id}/classes
          const [body, classes] = await Promise.all([
            firstValueFrom(http.get<{ data: unknown }>(url(''))),
            firstValueFrom(http.get<{ data: unknown[] }>(url('/classes'))).catch(() => ({ data: [] })),
          ]);
          patchState(store, { profile: { ...camelData<Person>(body), classes: camelKeys(classes.data ?? []) } as Person });
        } catch (error) {
          patchState(store, { error: apiErrorMessage(error, 'Não foi possível carregar o perfil completo.') + ' Exibindo os dados da listagem.' });
        } finally {
          patchState(store, { loading: false });
        }
      },

      async upload(files: File[]): Promise<void> {
        if (!files.length || store.docsUploading()) return;
        const valid = files.filter(file => file.size <= 20 * 1024 * 1024 && /\.(pdf|png|jpe?g|gif|webp|bmp|xlsx?)$/i.test(file.name));
        if (!valid.length) { patchState(store, { docsError: 'Selecione arquivos permitidos com até 20 MB.' }); return; }
        patchState(store, { docsUploading: true, docsError: '' });
        try {
          for (const file of valid) {
            const body = new FormData();
            body.append('file', file);
            body.append('name', file.name);
            await firstValueFrom(http.post(url('/documents'), body));
          }
          await loadDocuments();
        } catch (error) {
          patchState(store, { docsError: apiErrorMessage(error, 'Não foi possível enviar um ou mais documentos.') });
        } finally {
          patchState(store, { docsUploading: false });
        }
      },

      async deleteDocument(doc: DocItem): Promise<void> {
        try {
          await firstValueFrom(http.delete(apiUrl(`documents/${doc.id}`)));
          patchState(store, ({ documents }) => ({ documents: documents.filter(item => item !== doc) }));
        } catch (error) {
          patchState(store, { docsError: apiErrorMessage(error, 'Não foi possível excluir o documento.') });
        }
      },

      async deleteRelation(tab: RelationTab, row: IGridRow): Promise<void> {
        patchState(store, { relationError: '' });
        try {
          await firstValueFrom(http.delete(apiUrl(rowEndpoint(tab, row))));
          afterChange();
        } catch (error) {
          patchState(store, { relationError: apiErrorMessage(error, 'Não foi possível remover o registro.') });
        }
      },

      /** Edição na célula: PATCH com o campo em snake_case (escola usa o endereço do vínculo). */
      persistCell(tab: RelationTab): (request: IGridCellPersistRequest) => Observable<unknown> {
        return request => {
          const endpoint = tab === 'schools' ? `schools/${request.row['schoolId']}/apprentices/${store.apprenticeId()}` : rowEndpoint(tab, request.row);
          const value = request.field === 'payroll' ? isOn(request.value) : request.value;
          return http.patch(apiUrl(endpoint), snakeKeys({ [request.field]: value })).pipe(tap(() => void loadSummary()));
        };
      },
    };
  }),
);

import { GridRemoteConfig, IGridColumn, IGridRow } from '@shared/components/grid-table';
import { ApprenticeProfile } from './apprentice.models';
import { RelationKind } from '@shared/models/apprentice-relation-form.models';

export type Person = ApprenticeProfile & Record<string, unknown>;

export type TabId = 'about' | 'courses' | 'contracts' | 'schools' | 'contacts' | 'classes' | 'documents' | 'activities' | 'occurrences';

export interface InfoItem { label: string; value: string }

export type RelationTab = RelationKind;

export interface DocItem {
  id?: string | number;
  name: string;
  kind: string;
  size: string;
  date: string;
  path?: string;
  url?: string;
  documentType?: string;
  contentType?: string;
}

/** Resumo das abas (os cartões do "Visualizar" do legado), de `apprentices/{id}/overview`. */
export interface Summary { contracts: Record<string, unknown>[]; schools: Record<string, unknown>[]; contacts: Record<string, unknown>[] }

export interface ProfileTable { title: string; empty: string; remote: GridRemoteConfig<IGridRow>; columns: IGridColumn[] }

export interface ProfileTables {
  relations: Record<RelationTab, ProfileTable>;
  /** Ocorrências registradas nos contratos (segunda tabela da aba Ocorrências). */
  contractNotes: { remote: GridRemoteConfig<IGridRow>; columns: IGridColumn[] };
}

export interface ProfileState {
  apprenticeId: string;
  profile: Person | null;
  loading: boolean;
  error: string;
  summary: Summary | null;
  relationError: string;
  documents: DocItem[];
  docsLoading: boolean;
  docsUploading: boolean;
  docsError: string;
  documentSearch: string;
  documentTypeFilter: string;
  /** Os documentos só são buscados quando a aba abre. */
  docsLoaded: boolean;
  /** Sobe a cada alteração, para a tabela da aba buscar de novo. */
  reloads: number;
}

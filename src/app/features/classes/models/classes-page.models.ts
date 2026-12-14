import { QueryValue } from '@shared/grid/utils/v2-table';
import { CrudOption } from '@shared/crud/models/crud.models';

export type Row = Record<string, any>;

export type Tab = 'initiation' | 'formation' | 'fixed' | 'apprentices';

export interface TabInfo { id: Tab; label: string; icon: string; title: string; text: string; params: Record<string, QueryValue> }

export interface ClassesPageState {
  tab: Tab;
  /** Rotina em andamento. */
  running: string | null;
  notice: string | null;
  error: string | null;
  /** Aprendizes que a rotina de situação não atualizou. */
  pending: Row[] | null;
  /** Turmas dos selects (grande): só quando um deles aparece. */
  allClasses: CrudOption[];
  classesLoaded: boolean;
  personalityOpen: boolean;
  average: string | number | null;
  days: string | number | null;
  upcomingClass: number | null;
  term: string;
  upcoming: Row[];
  loadingUpcoming: boolean;
}

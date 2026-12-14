import { CrudOption } from '@shared/crud/models/crud.models';

export type Row = Record<string, any>;

export type Mode = { kind: 'subject' } | { kind: 'room'; room: Row } | { kind: 'lessons'; room: Row } | { kind: 'knowledge'; room: Row } | { kind: 'application'; application: Row };

export interface ClassStructureState {
  classId: string;
  rooms: Row[];
  lessons: Row[];
  applications: Row[];
  lessonTerm: string;
  mode: Mode | null;
  busy: boolean;
  loading: boolean;
  error: string | null;
  notice: string | null;
  /** Listas dos formulários, buscadas na primeira vez que são abertos. */
  subjects: CrudOption[];
  employees: CrudOption[];
  lessonCatalog: CrudOption[];
  tests: CrudOption[];
}

export type ListKey = 'subjects' | 'employees' | 'lessonCatalog' | 'tests';

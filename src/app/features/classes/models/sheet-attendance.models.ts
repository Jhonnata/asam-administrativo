import { CrudOption } from '@shared/crud/models/crud.models';

export type Row = Record<string, any>;

export type Mark = 'present' | 'absent';

export interface SheetAttendanceState {
  sheetId: string;
  rows: Row[];
  /** Inscritos da turma, para "Adicionar Aprendiz(es)". */
  subscribers: CrudOption[];
  loading: boolean;
  busy: boolean;
  notice: string | null;
  error: string | null;
  selected: Set<number>;
}

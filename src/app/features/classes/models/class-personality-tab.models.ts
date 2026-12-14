import { CrudOption } from '@shared/crud/models/crud.models';

export type Row = Record<string, any>;

export interface ClassPersonalityState {
  classId: string;
  tests: CrudOption[];
  applications: Row[];
  /** Aplicação aberta. */
  selected: Row | null;
  attempts: Row[];
  /** Resultado de cada tentativa já consultada. */
  results: Record<number, Row>;
  loading: boolean;
  busy: boolean;
  notice: string | null;
  error: string | null;
}

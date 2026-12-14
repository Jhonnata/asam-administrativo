import { CrudOption } from '@shared/crud/models/crud.models';

export type Row = Record<string, any>;

export interface AssessmentSubscribersState {
  /** Endereço dos inscritos da avaliação aberta. */
  base: string;
  rows: Row[];
  subscribers: CrudOption[];
  loading: boolean;
  notice: string | null;
  error: string | null;
}

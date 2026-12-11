import { ApprenticeRow } from './apprentice.models';
export interface HistoryItem extends Record<string, unknown> {
  id?: number | string;
  status?: string;
  createdAt?: string;
  justification?: string;
}

export type CadastralRow = ApprenticeRow & { cadastralOpen?: boolean };

export interface CadastralState {
  /** Aprendiz com o histórico aberto. */
  selected: CadastralRow | null;
  history: HistoryItem[];
  loadingHistory: boolean;
}

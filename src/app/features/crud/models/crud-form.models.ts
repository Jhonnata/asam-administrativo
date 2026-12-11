import { CrudOption } from './crud.models';

/** Uma atividade como a ponte do grid entrega (chaves em camelCase). */
export interface HistoryEntry { id: string | number; author: string; createdAt: string; text: string; oldValue: string | null; newValue: string | null }

export interface CrudSuggestion { text: string; sub?: string }

export interface CrudFormValues {
  values: Record<string, unknown>;
  choices: Record<string, CrudOption[]>;
  suggestions: Record<string, CrudSuggestion[]>;
  /** Aviso embaixo do campo que consulta CEP ou outro serviço. */
  lookupState: Record<string, string>;
  history: HistoryEntry[];
}

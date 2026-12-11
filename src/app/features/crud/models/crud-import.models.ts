export interface ImportResult { inserted: number; updated: number; unchanged: number; restored?: number; rejected: { row?: number; line?: number; message?: string; errors?: unknown }[] }

export interface CrudImportState {
  file: File | null;
  busy: boolean;
  error: string | null;
  result: ImportResult | null;
  /** O resultado à vista é de uma simulação (nada foi gravado). */
  simulated: boolean;
}

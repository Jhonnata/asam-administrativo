export interface ImportResult { inserted: number; updated: number; unchanged: number; rejected: unknown[] }

export interface ImportState {
  file: File | null;
  importing: boolean;
  message: string;
}

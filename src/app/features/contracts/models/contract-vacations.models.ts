export interface VacationsState {
  saving: boolean;
  printing: boolean;
  error: string | null;
  badgeError: string | null;
  errors: Record<string, string>;
  /** Sobe a cada período incluído, para a lista recarregar. */
  version: number;
}

export interface VacationFormValue {
  startedAt: string;
  endedAt: string;
  type: string;
  note: string;
}

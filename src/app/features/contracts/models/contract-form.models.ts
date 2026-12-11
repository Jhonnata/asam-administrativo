export type Row = Record<string, any>;

export interface ContractFormState {
  apprentices: { id: any; text: string }[];
  partners: { id: any; text: string }[];
  classes: { id: string; text: string }[];
  saving: boolean;
  error: string | null;
  /** Erros por campo. */
  errors: Record<string, string>;
}

/** Andamento do salvamento do formulário aberto num painel. */
export interface FormState {
  saving: boolean;
  error: string | null;
  /** Erro da API por campo. */
  errors: Record<string, string>;
}

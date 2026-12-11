export interface DecisionOptions {
  mode: 'approve' | 'disapprove';
  stepName: string;
  /** Números das inscrições escolhidas (um ou vários). */
  numbers: string[];
  /** Próxima etapa, quando houver: a aprovação pode já colocar a inscrição nela. */
  nextStep?: { id: number; name: string } | null;
}

export interface DecisionResult {
  note: string | null;
  next_step_id?: number | null;
  notify?: boolean;
  message?: string | null;
  /** Reprovação: abrir o agendamento de entrevista depois (como a opção "Criar Entrevista?" do admin antigo). */
  interview?: boolean;
}

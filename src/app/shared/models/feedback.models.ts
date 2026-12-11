export interface FeedbackState {
  /** Aviso de sucesso, some sozinho. */
  notice: string | null;
  error: string | null;
  /** Sobe a cada alteração gravada, para as tabelas recarregarem. */
  version: number;
}

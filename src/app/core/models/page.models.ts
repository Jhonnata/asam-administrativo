export interface PageData {
  title: string;
  subtitle: string;
  /** Módulo e ação exigidos pela tela (o guarda confere nas permissões do usuário). */
  module?: string;
  action?: string;
}
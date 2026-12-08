/** Item do menu lateral, em quantos níveis forem necessários. */
export interface NavNode {
  id: string;
  title: string;
  icon: NavIcon | null;
  route: string | null;
  queryParams?: Record<string, string> | null;
  /** Contador exibido ao lado do item. */
  badge?: number | null;
  badgeTone?: 'default' | 'warn';
  /** Tela ainda no admin antigo: aparece desabilitada. */
  pending?: boolean;
  children: NavNode[];
}

export interface NavCategory {
  id: string;
  category: string;
  items: NavNode[];
}

/** Classe do ícone do Nifty (`pli-*` linha, `psi-*` sólido), como o admin antigo guardava no `nav`. */
export type NavIcon = string;

export interface PageData {
  title: string;
  subtitle: string;
  /** Módulo e ação exigidos pela tela (o guarda confere nas permissões do usuário). */
  module?: string;
  action?: string;
}

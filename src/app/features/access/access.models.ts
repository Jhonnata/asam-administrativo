export interface AccessModule {
  key: string;
  name: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
  actions: string[];
}

export interface AccessAction {
  key: string;
  name: string;
  description: string | null;
}

/** Item da tabela `nav` (menu), como a API do editor do menu devolve. */
export interface NavigationItem {
  id: number;
  parent_id: number | null;
  title: string;
  icon: string | null;
  tags: string | null;
  /** null num grupo. */
  link: string | null;
  order: number | null;
  activated: boolean;
  /** Módulo cujo "ver" libera o link. */
  module_key: string | null;
  module_name: string | null;
  created_at: string | null;
  deleted_at: string | null;
}

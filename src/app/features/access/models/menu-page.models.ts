import { AccessModule, NavigationItem } from './access.models';

/** Linha da árvore: o item, sua profundidade e, nos links, a tela nova que ele abre. */
export interface TreeRow { item: NavigationItem; depth: number; isGroup: boolean; children: number; route: string | null; screenTitle: string | null }

export interface MenuPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

export interface MenuState {
  items: NavigationItem[];
  modules: AccessModule[];
  /** Mostrando os excluídos. */
  deleted: boolean;
  term: string;
  loading: boolean;
}

export interface MenuItemFormValue {
  title: string;
  parentId: number;
  link: string;
  module: string | null;
  icon: string;
  tags: string;
  order: number | null;
  activated: boolean;
}

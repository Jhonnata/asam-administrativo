import { PublicId } from '@core/utils/public-id';

export interface SiteMenuItem {
  id: PublicId;
  title: string;
  router_link: string | null;
  parent: number | string | null;
  icon: string | null;
  tags: string | null;
  order: number | null;
  activated?: boolean;
  deleted_at?: string | null;
  created_at?: string | null;
}

/** Corpo do POST/PATCH de `site/menu`. */
export interface SiteMenuItemBody {
  title: string;
  router_link: string | null;
  parent: string | number | null;
  icon: string | null;
  tags: string | null;
  order: number | null;
  activated: boolean;
}

export interface SiteMenuItemPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

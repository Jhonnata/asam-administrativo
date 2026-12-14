import { PublicId } from '@core/utils/public-id';

export interface SitePage {
  id: PublicId;
  title: string;
  slug: string | null;
  breadcrumbs: boolean;
  body: string | null;
  links: string | null;
  scripts: string | null;
  activated?: boolean;
  deleted_at?: string | null;
  created_at?: string | null;
}

/** Corpo do POST/PATCH de `site/pages`. */
export interface SitePageBody {
  title: string;
  slug: string | null;
  breadcrumbs: boolean;
  body: string | null;
  links: string | null;
  scripts: string | null;
  activated: boolean;
}

export interface SitePagePermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

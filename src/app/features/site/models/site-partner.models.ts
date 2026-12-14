import { PublicId } from '@core/utils/public-id';

export interface SitePartner {
  id: PublicId;
  name: string;
  image: string;
  description: string;
  emphasis: boolean;
  activated?: boolean;
  deleted_at?: string | null;
  created_at?: string | null;
}

/** Corpo do POST/PATCH de `site/partners`. */
export interface SitePartnerBody {
  name: string;
  image: string;
  description: string;
  emphasis: boolean;
  activated: boolean;
}

export interface SitePartnerPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

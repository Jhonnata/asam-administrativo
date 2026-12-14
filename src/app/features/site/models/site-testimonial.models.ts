import { PublicId } from '@core/utils/public-id';

export interface SiteTestimonial {
  id: PublicId;
  name: string | null;
  text: string;
  rate: number | null;
  image: string | null;
  order: number | null;
  is_partner: boolean;
  show_site: boolean;
  activated?: boolean;
  deleted_at?: string | null;
  created_at?: string | null;
}

/** Corpo do POST/PATCH de `site/testimonials`. */
export interface SiteTestimonialBody {
  name: string;
  rate: number | null;
  text: string;
  image: string | null;
  order: number | null;
  is_partner: boolean;
  show_site: boolean;
  activated: boolean;
}

export interface SiteTestimonialPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

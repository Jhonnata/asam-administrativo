import { PublicId } from '@core/utils/public-id';

export interface SiteFaq {
  id: PublicId;
  category: string;
  question: string;
  answer: string;
  order: number | null;
  show_home: boolean;
  activated?: boolean;
  deleted_at?: string | null;
  created_at?: string | null;
}

/** Corpo do POST/PATCH de `site/faqs`. */
export interface SiteFaqBody {
  category: string;
  order: number | null;
  question: string;
  answer: string;
  show_home: boolean;
  activated: boolean;
}

export interface SiteFaqPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

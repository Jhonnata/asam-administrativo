import { PublicId } from '@core/utils/public-id';

export interface DocumentCategory {
  id: PublicId;
  name: string;
  visible_to_apprentice: boolean;
  visible_to_partner: boolean;
  activated?: boolean;
  deleted_at?: string | null;
  created_at?: string | null;
}

/** Corpo do POST/PATCH de `document-categories`. */
export interface DocumentCategoryBody {
  name: string;
  visible_to_apprentice: boolean;
  visible_to_partner: boolean;
  activated: boolean;
}

export interface DocumentCategoryPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

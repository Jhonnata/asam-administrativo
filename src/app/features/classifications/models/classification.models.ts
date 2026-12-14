import { PublicId } from '@core/utils/public-id';

export interface Classification {
  id: PublicId;
  name: string;
  abbreviation: string;
  description: string | null;
  activated?: boolean;
  deleted_at?: string | null;
  created_at?: string | null;
}

/** Corpo do POST/PATCH de `classifications`. */
export interface ClassificationBody {
  name: string;
  abbreviation: string;
  description: string;
  activated: boolean;
}

export interface ClassificationPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

import { PublicId } from '@core/utils/public-id';

export interface Activity {
  id: PublicId;
  name: string;
  description: string | null;
  activated?: boolean;
  deleted_at?: string | null;
  created_at?: string | null;
}

/** Corpo do POST/PATCH de `subjects`. */
export interface ActivityBody {
  name: string;
  description: string | null;
  activated: boolean;
}

export interface ActivityPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

import { PublicId } from '@core/utils/public-id';

export interface Lesson {
  id: PublicId;
  name: string;
  description: string | null;
  updated_at: string | null;
  updated_by: string | null;
  activated?: boolean;
  deleted_at?: string | null;
  created_at?: string | null;
}

/** Corpo do POST/PATCH de `lessons`. */
export interface LessonBody {
  name: string;
  description: string | null;
  activated: boolean;
}

export interface LessonPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

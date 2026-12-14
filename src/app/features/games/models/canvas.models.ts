import { PublicId } from '@core/utils/public-id';

export interface CanvasItem {
  id: PublicId;
  name: string;
  description: string | null;
  help: string | null;
  score: number | null;
  timeout: string | null;
  class_id: string | number | null;
  lesson_id: string | number | null;
  started_at: string | null;
  finish_at: string | null;
  published: boolean;
  activated?: boolean;
  deleted_at?: string | null;
  created_at?: string | null;
}

/** Corpo do POST/PATCH de `canvas`. */
export interface CanvasItemBody {
  name: string;
  description: string | null;
  help: string | null;
  score: number | null;
  timeout: string | null;
  class_id: string | number | null;
  lesson_id: string | number | null;
  started_at: string | null;
  finish_at: string | null;
  published: boolean;
  activated: boolean;
}

export interface CanvasItemPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

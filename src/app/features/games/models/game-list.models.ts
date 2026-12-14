import { PublicId } from '@core/utils/public-id';

export interface GameItem {
  id: PublicId;
  name: string;
  description: string | null;
  style: string;
  view: string | null;
  score: number | null;
  image_url: string | null;
  started_at: string | null;
  finish_at: string | null;
  published: boolean;
  activated?: boolean;
  deleted_at?: string | null;
  created_at?: string | null;
}

/** Corpo do POST/PATCH de `games`. */
export interface GameItemBody {
  name: string;
  description: string | null;
  style: string | number | null;
  view: string | number | null;
  score: number | null;
  image_url: string | null;
  started_at: string | null;
  finish_at: string | null;
  published: boolean;
  activated: boolean;
}

export interface GameItemPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

import { PublicId } from '@core/utils/public-id';

export interface News {
  id: PublicId;
  title: string;
  slug: string | null;
  caption: string | null;
  content: string;
  tags: string | null;
  image: string | null;
  image_type: string | null;
  video: string | null;
  read_more_button: string | null;
  created_by: string | null;
  activated?: boolean;
  deleted_at?: string | null;
  created_at?: string | null;
}

/** Corpo do POST/PATCH de `news`. */
export interface NewsBody {
  title: string;
  slug: string | null;
  caption: string | null;
  content: string;
  tags: string | null;
  image: string | null;
  image_type: string | number | null;
  video: string | null;
  read_more_button: string | null;
  activated: boolean;
}

export interface NewsPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

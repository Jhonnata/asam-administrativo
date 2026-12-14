import { PublicId } from '@core/utils/public-id';

export interface Occurrence {
  id: PublicId;
  apprentice_id: string | number | null;
  apprentice_name: string | null;
  class_name: string | null;
  subject_name: string | null;
  pendencies: string[] | null;
  note: string | null;
  activated?: boolean;
  deleted_at?: string | null;
  created_at?: string | null;
}

/** Corpo do POST/PATCH de `occurrences`. */
export interface OccurrenceBody {
  apprentice_id: string | number | null;
  pendencies: string[];
  note: string | null;
}

export interface OccurrencePermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

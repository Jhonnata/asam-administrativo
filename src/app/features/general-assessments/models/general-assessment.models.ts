import { PublicId } from '@core/utils/public-id';

export interface GeneralAssessment {
  id: PublicId;
  name: string;
  description: string | null;
  grade: number | null;
  multiple_choice: boolean;
  published: boolean;
  activated?: boolean;
  deleted_at?: string | null;
  created_at?: string | null;
}

/** Corpo do POST/PATCH de `assessments`. */
export interface GeneralAssessmentBody {
  name: string;
  description: string | null;
  grade: number | null;
  multiple_choice: boolean;
  published: boolean;
  activated: boolean;
}

export interface GeneralAssessmentPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

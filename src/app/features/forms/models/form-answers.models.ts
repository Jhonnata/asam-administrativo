import { PublicId } from '@core/utils/public-id';

export interface FormSubmission {
  id: PublicId;
  apprentice_name: string;
  status: string;
  responses: number;
  updated_at: string | null;
  activated?: boolean;
  deleted_at?: string | null;
}

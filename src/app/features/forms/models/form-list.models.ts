import { PublicId } from '@core/utils/public-id';

export interface FormItem {
  id: PublicId;
  name: string;
  status: string;
  version: number;
  requires_approval: boolean;
  updated_at: string | null;
  activated?: boolean;
  deleted_at?: string | null;
  created_at?: string | null;
}

/** Corpo do POST/PATCH de `forms`. */
export interface FormItemBody {

}

export interface FormItemPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

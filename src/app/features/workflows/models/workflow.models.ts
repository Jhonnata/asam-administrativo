import { PublicId } from '@core/utils/public-id';

export interface Workflow {
  id: PublicId;
  name: string;
  description: string | null;
  status: string;
  nodes: number;
  tracked_apprentices: number;
  updated_at: string | null;
  activated?: boolean;
  deleted_at?: string | null;
  created_at?: string | null;
}

/** Corpo do POST/PATCH de `workflows`. */
export interface WorkflowBody {
  name: string;
  description: string | null;
  status: string | number | null;
}

export interface WorkflowPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

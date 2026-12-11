import { PublicId } from '../../../core/public-id';
import { StatusFilter } from '../../../shared/components/status-filter/status-filter.component';

export interface Employee {
  id: number;
  name: string;
  activated: boolean;
  created_at: string | null;
  deleted_at: string | null;
  employee_number: string | null;
  department_id: PublicId;
  department_name: string | null;
  designation_id: PublicId;
  designation_name: string | null;
  photo: string | null;
  photo_url: string | null;
  photo_thumb_url: string | null;
}

export interface Option { id: number; name: string }

export interface EmployeePermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}

export interface EmployeeFormValue {
  name: string;
  departmentId: PublicId | null;
  designationId: PublicId | null;
  activated: boolean;
}

export interface EmployeeFormState {
  saving: boolean;
  uploading: boolean;
  /** Foto atual (muda depois de um envio). */
  photo: string | null;
  error: string | null;
  errors: Record<string, string>;
}

export type ExportFormat = 'xlsx' | 'pdf';

export interface EmployeesState {
  status: StatusFilter;
  department: number | null;
  designation: number | null;
  departments: Option[];
  designations: Option[];
  exporting: ExportFormat | null;
  /** Funcionário com o crachá sendo gerado. */
  printing: number | null;
  form: EmployeeFormState;
}

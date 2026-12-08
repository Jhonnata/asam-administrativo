export interface Employee {
  id: number;
  name: string;
  activated: boolean;
  created_at: string | null;
  deleted_at: string | null;
  employee_number: string | null;
  department_id: number;
  department_name: string | null;
  designation_id: number;
  designation_name: string | null;
  photo: string | null;
  photo_url: string | null;
  photo_thumb_url: string | null;
}

export interface Option { id: number; name: string }

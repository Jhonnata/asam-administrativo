import { PublicId } from '@core/utils/public-id';

export interface AbsenceRow {
  sheet_id: PublicId;
  date: string | null;
  title: string | null;
  class_id: PublicId;
  class_name: string | null;
  subject_name: string | null;
  day_of_week: string | null;
  apprentice: { id: PublicId; name: string | null; cpf: string | null; email: string | null; photo_url: string | null };
  partner: string | null;
  contract: { started_at: string | null; ended_at: string | null; status: string | null } | null;
  only_with_contract: boolean;
  distance_learning: boolean;
  present: boolean;
  g_forms: boolean;
  g_meet: boolean;
  assessment: boolean;
  activities: string | null;
  reason_absence: string | null;
  justified: string | null;
  justified_from: string | null;
  justified_to: string | null;
  note: string | null;
  tag: string | null;
  interviews: { subject: string | null; partner: string | null; attendance_date: string | null }[];
  [key: string]: unknown;
}

export interface Option { id: PublicId; text: string }

export interface ClassOption extends Option { onlyWithContract: boolean }

export interface AbsenceFilters {
  apprentice: { id: PublicId; text: string } | null;
  classId: PublicId | null;
  partnerId: PublicId | null;
  tag: string | null;
}

export interface Justification { justified: string; from: string; to: string }

export interface AbsencesState {
  filters: AbsenceFilters;
  classes: ClassOption[];
  partners: Option[];
  notice: string | null;
  error: string | null;
  saving: boolean;
  formError: string | null;
  exporting: 'xlsx' | 'pdf' | null;
  version: number;
}

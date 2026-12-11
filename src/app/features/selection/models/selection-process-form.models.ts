import { PublicId } from '../../../core/public-id';

export type TabKey = 'basics' | 'availability' | 'admission' | 'texts';

export interface Region { id: number; name: string; region: string | null; initial_cep: string; final_cep: string }

export interface AdmissionStep { step_id: number; name: string; order: number }

export interface AdmissionOption { id: PublicId; name: string; description: string | null; steps?: AdmissionStep[] }

export interface NewStep { name: string; description: string }

export interface Values {
  name: string; description: string; started_at: string; ended_at: string; length: string;
  birth_mode: 'year' | 'range'; birth_year: string; first_birth_month: string; second_birth_month: string;
  shift: string; allowed_region_ids: number[]; unlimited_places: boolean; male_places: number; female_places: number; lgbt_places: number;
  private: boolean; activated: boolean; admission_process_id: PublicId | null; replace_admission: boolean;
  signup_text: string; approval_text_male: string; approval_text_female: string; approval_text_lgbt: string;
}

export interface ProcessFormState {
  loading: boolean;
  saving: boolean;
  savingAdmission: boolean;
  error: string | null;
  notice: string | null;
  errors: Record<string, string>;
  /** Já tem inscritos: público e etapas ficam travados. */
  enrolled: boolean;
  /** Registro completo (a lista não traz os textos longos); depois de criar, o próprio processo criado. */
  current: Record<string, any> | null;
  regions: Region[];
  admissions: AdmissionOption[];
}

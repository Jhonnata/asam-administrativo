import { PublicId } from '../../../core/public-id';

export interface Enrollment { number: string; status: string | null; approved_at: string | null; process_id: PublicId; process_name: string; started_at: string | null; ended_at: string | null; step_name: string | null }

export interface Found { id: number; name: string; social_name: string | null; cpf: string | null; email: string | null; activated: boolean; enrollments?: Enrollment[] }

export interface FindApplicantState {
  searching: boolean;
  searched: boolean;
  results: Found[];
  error: string | null;
  notice: string | null;
  errors: Record<string, string>;
  /** Id do candidato sendo gravado. */
  saving: number | null;
}

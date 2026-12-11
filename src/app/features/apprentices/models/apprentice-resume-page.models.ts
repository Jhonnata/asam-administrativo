import { ApprenticeResume } from './apprentice-resume.models';
import { PublicId } from '../../../core/public-id';
import { ResumeData } from './apprentice-resume.models';

/** Currículo como a v2 devolve (o conteúdo em data é guardado como está, em camelCase). */
export interface ApiResume { id: PublicId; apprentice_id: PublicId; apprentice_name?: string | null; selected_theme: string; selected_template: string; data: ResumeData }

export interface ResumeState {
  saving: boolean;
  message: string;
  /** Currículos gravados do aprendiz. */
  resumes: ApprenticeResume[];
}

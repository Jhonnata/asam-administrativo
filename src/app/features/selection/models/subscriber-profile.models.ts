import { ProcessStep } from './subscriber-actions.models';
import { PublicId } from '@core/utils/public-id';

export interface SubscriberStep extends ProcessStep {
  passed: boolean; entered_at?: string | null; approved?: boolean; approved_by?: string | null; approved_at?: string | null; note?: string | null;
  disapproved?: boolean; disapproved_by?: string | null; disapproved_at?: string | null; disapproved_note?: string | null;
  disapprovals?: { note: string | null; message: string | null; by: string | null; at: string | null }[];
}

export interface SubscriberInterview { id: number; step_name: string | null; subject: string | null; attendance_date: string | null; attendance_date_2: string | null; attendance_date_3: string | null; type: string | null; rescheduled: boolean; created_by: string | null; created_at: string | null; updated_by: string | null }

/** Uma linha das atividades do inscrito; nas de entrevista, `field` é `interview:<id da etapa>`. */
export interface SubscriberActivity { id: string; author: string; text: string; detail: string | null; field: string | null; createdAt: string }

export interface SubscriberKnowledge { uuid: string; subscriber_uuid: string; name: string | null; finished: boolean; finished_at: string | null; score: number | null }

export interface SubscriberPersonality { uuid: string; name: string; type: 'DISC' | 'BigFive' | 'MBTI' | string; status: string; result: { averages?: Record<string, string | number> | unknown[]; combinations?: Record<string, string | number> | null } | null; updated_at: string | null }

export interface ApplicantDetails {
  name: string; social_name: string | null; cpf: string | null; email: string | null; gender: string | null; race: string | null; birthdate: string | null;
  phone: string | null; cell_phone: string | null; zip: string | null; address: string | null; address_number: string | null; address_complement: string | null;
  address_district: string | null; city: string | null; state: string | null; activated: boolean; created_at: string | null;
}

export interface Subscriber {
  number: string;
  applicant: { id: number; name: string; social_name: string | null; email: string | null; cpf: string | null; cell_phone: string | null };
  gender: string | null; birthdate: string | null; enrolled_at: string | null; status: string; approved_at: string | null; apprentice_id: PublicId | null;
  current_step: number; current_step_name: string | null;
  passage?: { approved: boolean; disapproved: boolean; next_step_id: number | null };
  steps: SubscriberStep[];
  interviews: { opened: SubscriberInterview[]; finished: SubscriberInterview[] };
  other_processes: { id: number; name: string; step_name: string | null; started_at: string | null; ended_at: string | null; status: string; approved_at: string | null }[];
  knowledge_tests: SubscriberKnowledge[];
  personality_tests: SubscriberPersonality[];
}

export interface Answers { score: number; finished: boolean; questions: { question_id: number; name: string; points: number; score: number; answers: { description: string | null; is_correct: boolean | null; text: string | null; score: number; note?: string | null }[] }[] }

export interface ProfileState {
  processId: string;
  subscriber: Subscriber | null;
  error: string | null;
  notice: string | null;
  busy: boolean;
  /** Respostas abertas, pela inscrição no teste. */
  answers: Record<string, Answers>;
  /** Cadastro completo do candidato, quando aberto. */
  person: ApplicantDetails | null;
}

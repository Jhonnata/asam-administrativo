import { PublicId } from '../../../core/public-id';
/** Formato de uma entrevista, como a API v2 entrega (`GET interviews`). */
export interface Interview {
  id: number;
  subject: string;
  type: string | null;
  attendance_date: string | null;
  url: string | null;
  tag: string | null;
  description: string | null;
  note: string | null;
  follow_up: string | null;
  attended: boolean;
  info_status: InterviewReturn | null;
  send_email: boolean;
  show_to_apprentice: boolean;
  show_in_record: boolean;
  rescheduled: boolean;
  enrollment_number: string | null;
  step_id: number | null;
  next_step_id: number | null;
  step_approved: boolean;
  step_name: string | null;
  applicant_id: PublicId | null;
  apprentice_id: PublicId | null;
  partner: { id: PublicId; name: string | null } | null;
  person: InterviewPerson | null;
  created_by: string | null;
  updated_by: string | null;
}

export interface InterviewPerson {
  kind: 'applicant' | 'apprentice' | 'email';
  name: string | null;
  email: string | null;
  cpf: string | null;
  cell_phone: string | null;
}

/** Retorno dado ao candidato: positivo ou negativo. */
export type InterviewReturn = 'RP' | 'RN';

/** O que o calendário guarda em cada compromisso (`AsamCalendarEvent.data`). */
export interface InterviewData {
  row: Interview;
  color: string;
  phone: string;
  cpf: string;
  time: string;
  stepApproved: boolean;
  createdBy: string;
  updatedBy: string;
}

/** Filtros da coluna ao lado do calendário. */
export interface InterviewFilters {
  process: PublicId | null;
  step: number | null;
  status: string | null;
  mine: boolean;
  /** Só na agenda da triagem: mostra também quem não foi selecionado na etapa. */
  disapproved: boolean;
  search: string;
  tags: string[];
}

export const EMPTY_FILTERS: InterviewFilters = { process: null, step: null, status: null, mine: false, disapproved: false, search: '', tags: [] };

/** Campos que o formulário edita. `attendance_date` fica como "2026-03-10T14:00" até a gravação. */
export interface InterviewForm {
  subject: string;
  type: string | null;
  attendance_date: string;
  url: string;
  tag: string;
  description: string;
  note: string;
  follow_up: string;
  attended: boolean;
  info_status: InterviewReturn | null;
  send_email: boolean;
  show_to_apprentice: boolean;
  show_in_record: boolean;
}

/** Corpo de uma gravação: só vai o que o formulário mostrou. */
export type InterviewPayload = Partial<Omit<Interview, 'id' | 'person' | 'partner'>> & {
  applicant_ids?: PublicId[];
  apprentice_ids?: PublicId[];
  emails?: string[];
  cc?: string[];
  partner_id?: PublicId | null;
  enrollments?: string[];
  /** Na edição: avisar a pessoa quando a data muda. */
  notify?: boolean;
};

/** Agendamento em lote pela triagem: as inscrições escolhidas e a etapa. */
export interface ProcessSchedule {
  processId: PublicId;
  stepId: number | null;
  enrollments: string[];
  subject: string;
}

/** Uma alteração do histórico (chaves em camelCase, como a ponte do grid entrega). */
export interface InterviewHistoryEntry {
  id: string | number;
  author: string;
  createdAt: string;
  text: string;
  oldValue: string | null;
  newValue: string | null;
}

export type Params = Record<string, string | number | boolean>;

export interface SelectOption { id: number; text: string }

export interface PartnerOption { id: PublicId; text: string }

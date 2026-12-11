import { Interview, InterviewHistoryEntry, PartnerOption } from './interview.models';
import { AsamCalendarRange, AsamCalendarEvent, AsamCalendarDot } from '../../../shared/components/asam-calendar/asam-calendar.component';
import { InterviewFilters, InterviewData } from './interview.models';

export interface InterviewCalendarState {
  /** Agenda da triagem: só busca depois de escolhido o processo. */
  byProcess: boolean;
  range: AsamCalendarRange | null;
  filters: InterviewFilters;
  events: AsamCalendarEvent<InterviewData>[];
  /** Visão de ano: totais por dia, no lugar dos compromissos. */
  dots: Record<string, AsamCalendarDot[]> | null;
  loading: boolean;
  error: string | null;
  notice: string | null;
}

export type Params = Record<string, string | number | boolean>;

export interface InterviewFormState {
  record: Interview | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  errors: Record<string, string>;
  history: InterviewHistoryEntry[];
  partners: PartnerOption[];
}

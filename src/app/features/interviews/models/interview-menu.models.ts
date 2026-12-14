import { AsamCalendarEvent } from '@shared/components/asam-calendar/asam-calendar.component';
import { Interview, InterviewData, InterviewReturn } from './interview.models';

export interface InterviewMenuState { event: AsamCalendarEvent<InterviewData>; x: number; y: number }

/** Ação escolhida no menu, com o compromisso em que foi pedida. */
export type InterviewMenuAction = { id: string; title: string; row: Interview } & (
  { kind: 'return'; value: InterviewReturn; note?: string } | { kind: 'attend'; approve: boolean } | { kind: 'next-step' } | { kind: 'deactivate' } | { kind: 'email' }
);

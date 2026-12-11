import { AsamCalendarDot, AsamCalendarEvent } from '../../../shared/components/asam-calendar/asam-calendar.component';
import { tagColor } from '../configs/interview.configs';
import { hourOf } from './interview.dates';
import { Interview, InterviewData } from './interview.models';

/** Uma entrevista vira um compromisso do calendário. */
export function toCalendarEvent(row: Interview): AsamCalendarEvent<InterviewData> {
  /* "2026-03-10 14:00:00" → com "T", que o calendário entende sem trocar de fuso. */
  const start = new Date(String(row.attendance_date ?? '').replace(' ', 'T'));
  const color = tagColor(row.tag);
  return {
    id: String(row.id),
    title: String(row.person?.name ?? row.person?.email ?? row.subject),
    start,
    color,
    data: {
      row,
      color,
      phone: row.person?.cell_phone ?? '',
      cpf: row.person?.cpf ?? '',
      time: row.attendance_date ? hourOf(start) : '--:--',
      stepApproved: Boolean(row.step_approved),
      createdBy: row.created_by ?? '',
      updatedBy: row.updated_by ?? '',
    },
  };
}

/** Na visão de ano cada etiqueta do dia vira uma bolinha da sua cor. */
export function toCalendarDots(totals: { date: string; tag: string; total: number }[]): Record<string, AsamCalendarDot[]> {
  const dots: Record<string, AsamCalendarDot[]> = {};
  for (const item of totals) (dots[item.date] ??= []).push({ color: tagColor(item.tag), count: item.total });
  return dots;
}

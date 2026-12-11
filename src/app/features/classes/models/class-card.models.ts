import { PublicId } from '../../../core/public-id';
import { shortDate } from '../../../core/format';
import { PdfLine } from '../../../shared/utils/text-pdf';

export type SheetStatus = 'present' | 'absent' | 'pending';

export interface CardSheet { id: number; name: string | null; date: string | null; status: SheetStatus; justified: string | null }
export interface CardExam { name: string | null; type: string | null; score: number | null; finished_at: string | null; performed_at: string | null }
export interface CardConcept { name: string; abbreviation: string | null; description: string | null }
export interface CardClassroom {
  classroom_id: PublicId; subject_name: string; approved: boolean | null; note: string | null;
  average: number; performance: number; concept: CardConcept | null;
  average_marked: number; average_attended: number; average_absent: number;
  exams: CardExam[]; sheets: CardSheet[];
}
export interface CardTopic { lesson_id: PublicId; name: string; activated: boolean; present: boolean | null; concluded: boolean | null }

/** Pessoa do desempenho (`ApprenticeResource` da v2); o boletim só traz `id`, `name` e `ra`. */
export interface CardApprentice {
  id: PublicId; name: string; ra?: string | null; cpf?: string | null; email?: string | null; cell_phone?: string | null;
  photo_url?: string | null; address?: string | null; address_number?: string | null; address_city?: string | null;
  interest_area?: string[]; study_area?: string[];
}

/** Resposta de `report-card` e de `performance` (esta com mais dados do aprendiz). */
export interface ClassCard {
  apprentice: CardApprentice;
  class: { id: PublicId; name: string; course_name: string | null; course_hours: number | null; started_at: string | null; ended_at: string | null; day_of_week: string | null };
  enrollment: { status: string | null; concluded: boolean; concluded_at: string | null; contract_workload: string | null; issued_certificate: boolean; issued_certificate_at: string | null };
  frequency: { total_sheets: number; marked: number; attended: number; average_marked: number; average_attended: number; average_absent: number; workload_hours: number };
  general: { average: number; performance: number };
  classrooms: CardClassroom[];
  topics: CardTopic[];
  education_name?: string | null;
  performance_description?: string | null;
  certificate_template_id?: PublicId | null;
}

export type CardKind = 'boletim' | 'desempenho';
export const CARD_PATH: Record<CardKind, string> = { boletim: 'report-card', desempenho: 'performance' };

export const SHEET_LABEL: Record<SheetStatus, string> = { present: 'Presente', absent: 'Falta', pending: 'Sem registro' };

/** "75.5" → "75,50%"; sem valor vira travessão. */
export function percent(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : `${value.toFixed(2).replace('.', ',')}%`;
}

export function score(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : value.toFixed(2).replace('.', ',');
}

/** Nota de uma avaliação: aplicada no futuro e ainda sem nota aparece como travessão (como o legado). */
export function examScore(exam: CardExam, today = new Date().toISOString().slice(0, 10)): string {
  if ((exam.score === null || exam.score === 0) && (exam.performed_at ?? '') >= today) return '—';
  return score(exam.score);
}

/** Tom de um desempenho: verde a partir de 70, âmbar a partir de 50, vermelho abaixo. */
export function performanceTone(value: number): 'g' | 'a' | 'r' {
  return value >= 70 ? 'g' : value >= 50 ? 'a' : 'r';
}

export const TONE_COLOR: Record<'g' | 'a' | 'r', string> = { g: '#059669', a: '#d97706', r: '#dc2626' };

export function situation(room: CardClassroom): { label: string; tone: 'g' | 'r' | 'n' } {
  return room.approved === null ? { label: '—', tone: 'n' } : room.approved ? { label: 'Aprovado', tone: 'g' } : { label: 'Reprovado', tone: 'r' };
}

/** PDF do boletim: o que a tela mostra, sem o visual (A4 de texto). */
export function reportCardPdf(card: ClassCard): PdfLine[][] {
  const lines: PdfLine[] = [
    { text: `Boletim - Turma ${card.class.name}`, size: 18, bold: true },
    { text: `Aprendiz: ${card.apprentice.name}${card.apprentice.ra ? ` (RA ${card.apprentice.ra})` : ''}`, size: 11, gap: 6 },
    { text: `Curso: ${card.class.course_name ?? '—'}`, size: 11 },
    { text: `Média geral: ${score(card.general.average)}   |   Desempenho: ${percent(card.general.performance)}   |   Presença: ${percent(card.frequency.average_attended)}`, size: 11, bold: true, gap: 8 },
  ];
  for (const room of card.classrooms) {
    lines.push({ text: room.subject_name, size: 13, bold: true, gap: 16, color: '#25476a' });
    lines.push({ text: `Média ${score(room.average)}  |  Desempenho ${percent(room.performance)}  |  Presença ${percent(room.average_attended)}  |  Faltas ${percent(room.average_absent)}${room.concept ? `  |  Conceito ${room.concept.abbreviation ?? room.concept.name}` : ''}`, size: 10 });
    if (room.exams.length) lines.push({ text: 'Avaliações', size: 10.5, bold: true, gap: 6 });
    room.exams.forEach((exam, index) => lines.push({ text: `${index + 1}. ${exam.name ?? 'Avaliação'}: ${examScore(exam)}`, size: 10 }));
    if (room.sheets.length) lines.push({ text: 'Encontros', size: 10.5, bold: true, gap: 6 });
    room.sheets.forEach((sheet, index) => lines.push({ text: `${index + 1}. ${sheet.name ?? 'Encontro'} - ${sheet.date ? shortDate(sheet.date) : '—'} - ${SHEET_LABEL[sheet.status]}`, size: 10 }));
  }
  return [lines];
}

/** PDF do desempenho: dados do aprendiz, desempenho geral e por disciplina com o conceito e a descrição. */
export function performancePdf(card: ClassCard): PdfLine[][] {
  const person = card.apprentice;
  const lines: PdfLine[] = [
    { text: `Desempenho - Turma ${card.class.name}`, size: 18, bold: true },
    { text: `Aprendiz: ${person.name}`, size: 11, gap: 6 },
    { text: `CPF: ${person.cpf ?? '—'}   |   Telefone: ${person.cell_phone ?? '—'}   |   E-mail: ${person.email ?? '—'}`, size: 10 },
    { text: `Curso: ${card.class.course_name ?? '—'}`, size: 10 },
    { text: `Média geral: ${score(card.general.average)}   |   Desempenho: ${percent(card.general.performance)}`, size: 12, bold: true, gap: 8 },
  ];
  if (card.performance_description) lines.push({ text: card.performance_description, size: 10.5, gap: 8 });
  for (const room of card.classrooms) {
    lines.push({ text: room.subject_name, size: 13, bold: true, gap: 16, color: '#25476a' });
    lines.push({ text: `Presença ${percent(room.average_attended)}  |  Nota média ${score(room.average)}  |  Desempenho ${percent(room.performance)}`, size: 10 });
    if (room.concept?.description) lines.push({ text: `${room.concept.name}: ${room.concept.description}`, size: 10, gap: 3 });
  }
  return [lines];
}

export interface SubscriberOption { id: PublicId; name: string; cpf: string }

export interface ClassCardState {
  recording: boolean;
  recordError: string | null;
  card: ClassCard | null;
  subscribers: SubscriberOption[];
  loading: boolean;
  error: string | null;
  saving: boolean;
  notice: string | null;
}

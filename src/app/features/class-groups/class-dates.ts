/** "2026-03-10" (ou com hora) → data local para o `alg-datepicker`. */
export function dateOf(value: unknown): Date | null {
  const match = typeof value === 'string' ? /^(\d{4})-(\d{2})-(\d{2})/.exec(value) : null;
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}

/** Data do seletor → "2026-03-10" ('' sem data). */
export function dayOf(date: Date | null): string {
  if (!date || Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** Dias da turma de empresa como no legado (valor gravado em maiúsculas). */
export const WEEKDAYS = [
  { id: 'SEGUNDA', text: 'Segunda-feira' }, { id: 'TERÇA', text: 'Terça-feira' }, { id: 'QUARTA', text: 'Quarta-feira' },
  { id: 'QUINTA', text: 'Quinta-feira' }, { id: 'SEXTA', text: 'Sexta-feira' }, { id: 'SABADO', text: 'Sábado' },
];

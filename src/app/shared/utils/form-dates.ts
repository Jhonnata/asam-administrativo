/** "2026-03-10" ou "2026-03-10T14:00" → data local (o seletor trabalha com `Date`). */
export function toDate(value: unknown): Date | null {
  const match = typeof value === 'string' ? /^(\d{4})-(\d{2})-(\d{2})/.exec(value) : null;
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}

export function fromDate(date: Date | null): string {
  if (!date || Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function timeOf(value: unknown): string {
  return typeof value === 'string' && value.includes('T') ? value.slice(11, 16) : '';
}

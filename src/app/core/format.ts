/** Data e hora curtas em pt-BR; vazio vira travessão. */
export function shortDate(value: unknown, withTime = false): string {
  if (!value) return '—';
  const text = String(value);
  /* "2026-03-02" (sem hora) é lido como UTC e voltaria um dia no fuso do Brasil; trata como dia local. */
  const date = /^\d{4}-\d{2}-\d{2}$/.test(text) ? new Date(`${text}T00:00:00`) : new Date(text);
  if (Number.isNaN(date.getTime())) return '—';
  return withTime
    ? date.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString('pt-BR');
}

/** Iniciais para o avatar: duas primeiras palavras. */
export function initials(name: unknown): string {
  return String(name ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase() || '?';
}

/** "2026-03-10" (ou com hora) → data local, para o seletor de datas. */
export function parseDay(value: unknown): Date | null {
  const match = typeof value === 'string' ? /^(\d{4})-(\d{2})-(\d{2})/.exec(value) : null;
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}

/** Data local → "2026-03-10"; vazio quando não há data. */
export function formatDay(date: Date | null): string {
  if (!date || Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** "ANDRE DE SOUZA" → "Andre de Souza" (nomes que vêm em caixa alta do banco). */
export function titleCase(value: unknown): string {
  const small = new Set(['da', 'das', 'de', 'do', 'dos', 'e']);
  return String(value ?? '').toLowerCase().split(/\s+/).filter(Boolean)
    .map((word, index) => (index > 0 && small.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1))).join(' ');
}

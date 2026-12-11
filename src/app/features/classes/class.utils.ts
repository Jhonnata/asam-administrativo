/** Primeiro e último nome, como o carômetro do legado. */
export function shortName(name: unknown): string {
  const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1]}` : parts[0] ?? '';
}

/** Texto da turma nas buscas do legado: "nome - (dia)" e o curso embaixo. */
export function classOptionText(row: Record<string, any>): string {
  return `${row['name']}${row['day_of_week'] ? ` - (${row['day_of_week']})` : ''}${row['course_name'] ? ` · ${row['course_name']}` : ''}`;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));
}

/** Percentual do período da turma já decorrido, como o controller do legado (0 a 100, duas casas). */
export function classPeriodPercent(startedAt: unknown, endedAt: unknown, today = new Date()): number {
  const start = startedAt ? new Date(`${String(startedAt).slice(0, 10)}T00:00:00`) : null;
  const end = endedAt ? new Date(`${String(endedAt).slice(0, 10)}T00:00:00`) : null;
  if (!start || !end || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const day = 86_400_000;
  const total = Math.round((end.getTime() - start.getTime()) / day);
  const passed = Math.round((new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() - start.getTime()) / day);
  const percent = total > 0 ? (passed * 100) / total : 0;
  return Math.round(Math.max(0, Math.min(100, percent)) * 100) / 100;
}

/** Texto do curso no select do legado: "{nome} ({modalidade}) | ({duração}hrs)". */
export function courseText(row: Record<string, any>): string {
  return `${row['name']} (${row['modality']?.['name'] ?? ''}) | (${row['duration'] ?? ''}hrs)`;
}

/** Carga de 4 horas do contrato: o legado pintava a linha (`bg-workload`). */
export function isFourHours(value: unknown): boolean {
  return String(value ?? '').trim().toUpperCase().startsWith('4');
}

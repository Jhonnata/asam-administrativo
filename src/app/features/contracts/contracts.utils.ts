const iso = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** Atalhos de período do legado: mês atual, mês passado e a semana passada (segunda a domingo). */
export function periodPreset(preset: 'current' | 'previous' | 'week', now = new Date()): [string, string] {
  if (preset === 'week') {
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() || 7) - 1));
    return [iso(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 7)), iso(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 1))];
  }
  const month = preset === 'previous' ? now.getMonth() - 1 : now.getMonth();
  return [iso(new Date(now.getFullYear(), month, 1)), iso(new Date(now.getFullYear(), month + 1, 0))];
}

/** Texto da turma no select do legado: "nome (identificador)". */
export const classText = (row: Record<string, any>) => `${row['name']}${row['identifier'] ? ` (${row['identifier']})` : ''}`;

const TIME = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
const DECIMAL = /^\d+([.,]\d+)?$/;

/** "2,5" ou "2.5" → 2.5; vazio ou inválido → null. */
export function decimal(value: unknown): number | null {
  const text = String(value ?? '').trim();
  return DECIMAL.test(text) ? Number(text.replace(',', '.')) : null;
}

/** Pontuação no formato do legado: vírgula decimal. */
export function decimalText(value: unknown): string {
  return value === null || value === undefined || value === '' ? '' : String(value).replace('.', ',');
}

/** Problema de um tempo limite digitado ("00:05:00"); vazio é permitido. */
export function timeProblem(value: string): string | null {
  return value.trim() && !TIME.test(value.trim()) ? 'Informe o tempo no formato 00:05:00.' : null;
}

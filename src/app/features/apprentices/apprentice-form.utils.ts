import { snakeKeys } from '@core/utils/case';
import { BOOLEAN_FIELDS, FLAG_FIELDS, INTEGER_FIELDS, LIST_FIELDS } from './configs/apprentice-form.configs';
import { ApiRecord, FlagField } from './models/apprentice-form-page.models';

/** Formulário (camelCase) → corpo da v2 (snake_case, listas, números e sim/não). */
export function toApprenticePayload(values: ApiRecord, flags: Partial<Record<FlagField, boolean>> = {}): ApiRecord {
  const payload: ApiRecord = {};
  for (const [key, raw] of Object.entries(values)) {
    const value = typeof raw === 'string' ? raw.trim() : raw;
    if (key === 'education') { payload['educationId'] = value === '' || value === null || value === undefined ? null : Number(value); continue; }
    if ((LIST_FIELDS as readonly string[]).includes(key)) {
      payload[key] = (Array.isArray(value) ? value : String(value ?? '').split(/[;,]/)).map(item => String(item).trim()).filter(Boolean);
      continue;
    }
    if (INTEGER_FIELDS.includes(key)) { payload[key] = value === '' || value === null || value === undefined ? null : Number(value); continue; }
    if (BOOLEAN_FIELDS.includes(key)) { payload[key] = value === '' || value === null || value === undefined ? null : value === true || value === 'true' || value === '1'; continue; }
    if ((FLAG_FIELDS as readonly string[]).includes(key) && key in flags && !flags[key as FlagField]) { payload[key] = null; continue; }
    if (key === 'activated') { payload[key] = Boolean(value); continue; }
    payload[key] = value === '' || value === undefined ? null : value;
  }
  return snakeKeys(payload);
}

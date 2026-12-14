import { CrudField, CrudOption } from '../models/crud.models';

export function isEmpty(value: unknown): boolean {
  return value === null || value === undefined || (typeof value === 'string' && !value.trim());
}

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

/** Valor da API no formato do campo. */
export function toForm(field: CrudField, raw: unknown): unknown {
  switch (field.type) {
    case 'switch': return raw === undefined || raw === null ? true : Boolean(raw);
    case 'date': return typeof raw === 'string' ? raw.slice(0, 10) : '';
    case 'datetime': return typeof raw === 'string' ? raw.replace(' ', 'T').slice(0, 16) : '';
    case 'time': return typeof raw === 'string' ? raw.slice(0, 5) : '';
    case 'number': return raw === null || raw === undefined ? null : Number(raw);
    case 'select': return raw === undefined ? null : raw;
    default: return raw === null || raw === undefined ? '' : String(raw);
  }
}

/** Valor do campo no formato que a API grava. */
export function toApi(field: CrudField, value: unknown): unknown {
  let result: unknown;
  switch (field.type) {
    case 'switch': result = Boolean(value); break;
    case 'number': result = value === '' || value === null || value === undefined ? null : Number(value); break;
    case 'select': result = value === '' || value === undefined ? null : value; break;
    case 'datetime': result = typeof value === 'string' && value ? value.replace('T', ' ') + ':00' : null; break;
    default: result = typeof value === 'string' ? value.trim() : value;
  }
  if (result === '' && (field.nullable || field.type === 'date' || field.type === 'time')) result = null;
  return field.write ? field.write(result) : result;
}

/** Item de uma lista que vem da API. */
export function toOption(field: CrudField, row: Record<string, any>): CrudOption {
  const source = field.source!;
  return { id: row[source.value ?? 'id'], text: source.textOf ? source.textOf(row) : String(row[source.text ?? 'name'] ?? '') };
}

/** Garante que o valor atual exista na lista (cidade vinda do CEP ou gravada com outra grafia). */
export function withValue(options: CrudOption[], value: string): CrudOption[] {
  return options.some(option => String(option.id).toUpperCase() === value.toUpperCase()) ? options : [{ id: value, text: value }, ...options];
}

/** Máscaras do legado (masked-input/cleave): CEP 99999-999, telefone (99) 9999-9999 / (99) 99999-9999, CPF e CNPJ. */
export function mask(kind: NonNullable<CrudField['mask']>, raw: string): string {
  const digits = raw.replace(/\D/g, '');
  const apply = (pattern: string, size: number) => {
    let index = 0;
    let out = '';
    for (const char of pattern) {
      if (index >= Math.min(digits.length, size)) break;
      out += char === '9' ? digits[index++] : char;
    }
    return out;
  };
  switch (kind) {
    case 'cep': return apply('99999-999', 8);
    case 'cpf': return apply('999.999.999-99', 11);
    case 'cnpj': return apply('99.999.999/9999-99', 14);
    case 'phone': return digits.length > 10 ? apply('(99) 99999-9999', 11) : apply('(99) 9999-9999', 10);
  }
}

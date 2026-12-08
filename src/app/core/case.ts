/**
 * A v2 fala snake_case; as telas que vieram do admin antigo usam camelCase.
 * Estas funções convertem as chaves (em profundidade) nos dois sentidos.
 */
type Json = unknown;

const toCamel = (key: string) => key.replace(/_([a-z0-9])/g, (_, char: string) => char.toUpperCase());
const toSnake = (key: string) => key.replace(/[A-Z]/g, char => '_' + char.toLowerCase());

function convert(value: Json, rename: (key: string) => string): Json {
  if (Array.isArray(value)) return value.map(item => convert(item, rename));
  if (value === null || typeof value !== 'object' || value instanceof Blob || value instanceof Date) return value;
  return Object.fromEntries(Object.entries(value as Record<string, Json>).map(([key, item]) => [rename(key), convert(item, rename)]));
}

export function camelKeys<T = Record<string, unknown>>(value: unknown): T {
  return convert(value, toCamel) as T;
}

export function snakeKeys<T = Record<string, unknown>>(value: unknown): T {
  return convert(value, toSnake) as T;
}

/** Corpo `{data}` da v2, já em camelCase. */
export function camelData<T = Record<string, unknown>>(body: unknown): T {
  return camelKeys<T>((body as { data?: unknown } | null)?.data ?? null);
}

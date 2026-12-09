const pad = (value: number): string => String(value).padStart(2, '0');

/** Data local no formato que a API pede ("2026-03-10"). */
export function ymd(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "14:30" a partir de uma data. */
export function hourOf(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "2026-03-10 14:00:00", para gravar a data e a hora. */
export function stamp(date: Date): string {
  return `${ymd(date)} ${hourOf(date)}:00`;
}

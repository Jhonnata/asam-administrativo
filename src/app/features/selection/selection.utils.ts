import { PROFILE_TEXTS } from './configs/personality-texts.configs';
import { MBTI_PAIRS, TRAITS } from './configs/subscribers.configs';
import { SubscriberPersonality } from './models/subscriber-profile.models';

/** Link do WhatsApp com o DDI do Brasil quando o número vem só com DDD. */
export function whatsappUrl(phone: string | null | undefined): string | null {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (digits.length < 10) return null;
  return `https://wa.me/${digits.length <= 11 ? `55${digits}` : digits}`;
}

export function mbtiType(test: SubscriberPersonality): string | null {
  const averages = test.result?.averages;
  return test.type === 'MBTI' && averages && !Array.isArray(averages) ? String(averages['MBTI'] ?? '') || null : null;
}

/** Barras do resultado: Big Five de 0 a 5, DISC e combinações em %, MBTI como o par predominante. */
export function personalityBars(test: SubscriberPersonality): { label: string; percent: number; text: string }[] {
  const averages = test.result?.averages;
  if (!averages || Array.isArray(averages)) return [];
  if (test.type === 'MBTI') {
    return MBTI_PAIRS.map(([a, b, labelA, labelB]) => {
      const left = Number(averages[a] ?? 0), right = Number(averages[b] ?? 0);
      const winner = left >= right ? { label: `${labelA} (${a})`, value: left } : { label: `${labelB} (${b})`, value: right };
      return { label: winner.label, percent: winner.value, text: `${Math.round(winner.value)}%` };
    });
  }
  const scale = test.type === 'BigFive' ? 5 : 100;
  const main = Object.entries(averages).map(([key, value]) => ({ label: TRAITS[key] ?? key, percent: (Number(value) / scale) * 100, text: test.type === 'BigFive' ? Number(value).toFixed(1) : `${Math.round(Number(value))}%` }));
  const combinations = test.result?.combinations && !Array.isArray(test.result.combinations)
    ? Object.entries(test.result.combinations).map(([key, value]) => ({ label: key, percent: Number(value), text: `${Math.round(Number(value))}%` }))
    : [];
  return [...main, ...combinations];
}

export const cpfMask = (value: string): string => value.replace(/\D/g, '').slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');

/** "Nascidos em": o ano ou o intervalo de meses, nas linhas da lista (camelCase). */
export function birthLabel(row: Record<string, unknown>): string {
  if (row['birthYear']) return `Nascidos em ${row['birthYear']}`;
  const month = (value: unknown) => String(value).slice(0, 7).split('-').reverse().join('/');
  if (!row['firstBirthMonth']) return 'Sem restrição de ano de nascimento';
  return row['secondBirthMonth'] ? `Nascidos de ${month(row['firstBirthMonth'])} a ${month(row['secondBirthMonth'])}` : `Nascidos em ${month(row['firstBirthMonth'])}`;
}

/** Explicação do resultado: o tipo MBTI, ou cada traço (do mais forte ao mais fraco; no Big Five com o nível). */
export function personalityTexts(test: SubscriberPersonality): { heading: string; description: string }[] {
  const heading = (name: string, extra?: string) => extra ? `${name} · ${extra}` : name;
  const type = mbtiType(test);
  if (type) {
    const text = PROFILE_TEXTS[type];
    return text ? [{ heading: heading(type, text.name), description: text.description }] : [];
  }
  const averages = test.result?.averages;
  if (!averages || Array.isArray(averages)) return [];
  return Object.entries(averages)
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .flatMap(([key, value]) => {
      const text = PROFILE_TEXTS[key];
      if (!text) return [];
      const level = test.type === 'BigFive' ? (Number(value) >= 4 ? 'Alta' : Number(value) < 2.8 ? 'Baixa' : 'Média') : text.title;
      return [{ heading: heading(text.name, level), description: text.description }];
    });
}

/** Dias de hoje até o início e o fim do período. */
function periodDays(row: Record<string, unknown>): { start: number; end: number } {
  const day = (value: unknown) => value ? Math.floor((new Date(String(value).slice(0, 10) + 'T00:00:00').getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000) : NaN;
  return { start: day(row['startedAt']), end: day(row['endedAt']) };
}

export function processSituation(row: Record<string, unknown>): { label: string; tone: string } {
  const { start, end } = periodDays(row);
  if (start > 0) return { label: 'Agendado', tone: 'b' };
  if (end < 0) return { label: 'Encerrado', tone: 'n' };
  if (end <= 7) return { label: 'Encerrando', tone: 'a' };
  return { label: 'Em andamento', tone: 'g' };
}

export function processRemaining(row: Record<string, unknown>): string {
  const { start, end } = periodDays(row);
  if (Number.isNaN(end)) return '';
  if (start > 0) return `começa em ${start} dia${start === 1 ? '' : 's'}`;
  if (end < 0) return 'encerrado';
  return end === 0 ? 'encerra hoje' : `${end} dia${end === 1 ? '' : 's'} restante${end === 1 ? '' : 's'}`;
}

import { MONTHS } from './configs/teaching-indicators.configs';
import { MonthSeries, TeachingColors, TeachingIndicators, TeachingYear } from './models/teaching-indicators.models';
import { fmtNum } from './services/chart-options';
import { compareBarOption } from './services/teaching-chart-options';

const sum = (values: (number | null)[], upTo: number) => values.slice(0, upTo).reduce<number>((acc, value) => acc + (value ?? 0), 0);

/** Cartões do topo, sempre comparando com o mesmo período do ano anterior. */
export function teachingKpis(data: TeachingIndicators) {
  const { current, previous } = data;
  /* meses do ano escolhido que já começaram: o anterior é comparado no mesmo período */
  const months = current.startedByMonth.filter(value => value !== null).length;
  const partial = months < 12;
  const period = partial ? `até ${MONTHS[months - 1]?.toLowerCase() ?? ''} de ${data.previousYear}` : `em ${data.previousYear}`;
  const delta = (now: number, before: number, higherIsBetter: boolean) => {
    if (!before) return { trend: '', dir: 'eq' as const };
    const change = (now - before) / before;
    const text = `${change > 0 ? '+' : ''}${(change * 100).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}%`;
    const dir = Math.abs(change) < .005 ? 'eq' as const : (change > 0) === higherIsBetter ? 'up' as const : 'dn' as const;
    return { trend: text, dir };
  };
  const hiredBefore = sum(previous.startedByMonth, months);
  const endedBefore = sum(previous.endedByMonth, months);
  const effective = current.endReasons.find(reason => reason.status === 'E')?.total ?? 0;
  const effectiveBefore = previous.endReasons.find(reason => reason.status === 'E')?.total ?? 0;
  const active = current.activeByMonth[months - 1] ?? 0;
  const activeBefore = previous.activeByMonth[months - 1] ?? 0;
  return [
    { label: 'Contratações', value: fmtNum(current.hired), sub: `${fmtNum(hiredBefore)} ${period}`, ...delta(current.hired, hiredBefore, true), icon: 'users', bg: '#EEF2FF', color: '#6366F1' },
    { label: 'Encerramentos', value: fmtNum(current.ended), sub: `${fmtNum(endedBefore)} ${period}`, ...delta(current.ended, endedBefore, false), icon: 'filter', bg: '#FFF7ED', color: '#EA580C' },
    {
      label: 'Efetivações', value: fmtNum(effective), icon: 'building', bg: '#E0F2F1', color: '#00897B',
      sub: current.ended ? `${Math.round(effective / current.ended * 100)}% dos encerramentos` : 'Nenhum encerramento',
      ...(partial ? { trend: '', dir: 'eq' as const } : delta(effective, effectiveBefore, true)),
    },
    { label: `Contratos ativos em ${MONTHS[months - 1]?.toLowerCase() ?? ''}`, value: fmtNum(active), sub: `${fmtNum(activeBefore)} em ${MONTHS[months - 1]?.toLowerCase() ?? ''} de ${data.previousYear}`, ...delta(active, activeBefore, true), icon: 'calendar', bg: '#F5F3FF', color: '#7C3AED' },
  ];
}

export function monthChart(data: TeachingIndicators, series: MonthSeries, colors: TeachingColors) {
  const key = ({ started: 'startedByMonth', ended: 'endedByMonth', active: 'activeByMonth' } as const)[series];
  return compareBarOption(MONTHS, [
    { name: String(data.previousYear), data: data.previous[key], color: colors.previous },
    { name: String(data.year), data: data.current[key], color: colors.current },
  ], colors.palette);
}

/** Mesmas categorias nos dois anos, na ordem que a API manda. */
export function compareChart(data: TeachingIndicators, rows: (year: TeachingYear) => { label: string; total: number }[], colors: TeachingColors, horizontal = false) {
  const now = rows(data.current);
  const before = rows(data.previous);
  return compareBarOption(now.map(row => row.label), [
    { name: String(data.previousYear), data: now.map(row => before.find(other => other.label === row.label)?.total ?? 0), color: colors.previous },
    { name: String(data.year), data: now.map(row => row.total), color: colors.current },
  ], colors.palette, horizontal);
}

export function ageChart(data: TeachingIndicators, colors: TeachingColors) {
  const ages = [...new Set([...data.previous.age, ...data.current.age].map(row => row.age))].sort((a, b) => a - b);
  const values = (year: TeachingYear) => ages.map(age => year.age.find(row => row.age === age)?.total ?? 0);
  return compareBarOption(ages.map(age => `${age} anos`), [
    { name: String(data.previousYear), data: values(data.previous), color: colors.previous },
    { name: String(data.year), data: values(data.current), color: colors.current },
  ], colors.palette);
}

export function initiationChart(data: TeachingIndicators, colors: TeachingColors) {
  const rows = data.current.initiationAbsences;
  return compareBarOption(rows.map(row => `${row.class}ª`), [{ name: String(data.year), data: rows.map(row => row.total), color: colors.current }], colors.palette);
}

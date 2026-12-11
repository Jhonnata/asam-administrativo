import { MonthSeries } from '../models/teaching-indicators.models';

export const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
/** Primeiro ano com dados no sistema (a API compara com o anterior). */
const FIRST_YEAR = 2010;
/** Cor da série do ano anterior em cada tema. */
export const PREVIOUS_COLOR = { light: '#b9c6d6', dark: '#4a5668' };

export const YEAR_OPTIONS = Array.from({ length: new Date().getFullYear() - FIRST_YEAR + 1 }, (_, index) => {
  const year = new Date().getFullYear() - index;
  return { id: year, text: String(year) };
});

export const MONTH_SERIES_OPTIONS: { id: MonthSeries; text: string }[] = [
  { id: 'started', text: 'Iniciados' }, { id: 'ended', text: 'Encerrados' }, { id: 'active', text: 'Ativos' },
];

export const MONTH_SERIES_HINTS: Record<MonthSeries, string> = {
  started: 'Contratos iniciados em cada mês',
  ended: 'Contratos encerrados em cada mês',
  active: 'Contratos em vigor em algum dia do mês',
};

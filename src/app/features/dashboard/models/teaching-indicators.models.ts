import { ChartPalette } from './teaching-chart-options.models';

/** Indicadores de ensino de um ano (`GET reports/teaching-indicators`). Meses que ainda não começaram vêm nulos. */
export interface TeachingYear {
  year: number;
  hired: number;
  ended: number;
  startedByMonth: (number | null)[];
  endedByMonth: (number | null)[];
  activeByMonth: (number | null)[];
  endReasons: { status: string; label: string; total: number }[];
  gender: { key: string; label: string; total: number }[];
  age: { age: number; total: number }[];
  absencesByModule: { key: string; label: string; total: number }[];
  initiationAbsences: { class: string; total: number }[];
}

export interface TeachingIndicators {
  year: number;
  previousYear: number;
  generatedAt: string;
  current: TeachingYear;
  previous: TeachingYear;
}

export type MonthSeries = 'started' | 'ended' | 'active';

export interface TeachingIndicatorsState {
  year: number;
  data: TeachingIndicators | null;
  loading: boolean;
  error: string;
  monthSeries: MonthSeries;
}

export interface TeachingColors { palette: ChartPalette; current: string; previous: string }

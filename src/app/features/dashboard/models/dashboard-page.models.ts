import { Metric } from '@shared/models/dashboard.metrics';
import { donutOption } from '../services/chart-options';
import { ChartItem } from './chart-options.models';

export type Panel = 'process' | 'apprentice' | 'contracts' | 'classes' | 'interview';

export interface Kpi {
  id: Metric;
  label: string;
  value: string;
  sub: string;
  trend: string;
  trendDir: 'up' | 'dn' | 'eq';
  icon: string;
  iconBg: string;
  iconColor: string;
  valColor: string;
}

export interface DonutPanel {
  id: Panel;
  title: string;
  sub: string;
  items: (ChartItem & { pct: string })[];
  option: ReturnType<typeof donutOption>;
}

export interface Attention {
  level: 'warning' | 'info' | 'success';
  text: string;
  detail: string;
  route: string | null;
  queryParams?: Record<string, string>;
}

export interface Shortcut {
  title: string;
  detail: string;
  route: string;
  queryParams?: Record<string, string>;
  icon: 'filter' | 'calendar' | 'academic' | 'users';
  bg: string;
  color: string;
}

/** O que o perfil pode abrir a partir do painel. */
export interface DashboardAccess { selection?: boolean; activeClasses?: boolean; teacherClasses?: boolean; apprentices?: boolean }

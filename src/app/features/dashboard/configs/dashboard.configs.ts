import { Metric } from '@shared/models/dashboard.metrics';
import { Panel } from '../models/dashboard-page.models';

/** Indicadores exibidos por perfil (ordem = ordem dos cartões). */
export const ROLE_METRICS: Record<string, Metric[]> = {
  ADM: ['apprentice', 'partner', 'classes', 'interview', 'process'],
  COO: ['apprentice', 'partner', 'classes', 'interview'],
  DEF: ['apprentice', 'partner', 'classes', 'interview', 'process'],
  DEP: ['apprentice', 'partner', 'interview', 'process'],
  DEV: ['apprentice', 'partner', 'classes', 'interview', 'process'],
  FIN: ['partner', 'interview', 'apprentice'],
  JUD: ['process', 'partner', 'classes'],
  PFR: ['classes', 'apprentice'],
  PTN: ['apprentice', 'partner'],
  SPM: ['apprentice', 'partner', 'process', 'interview'],
};

/** Gráficos de rosca por perfil (o primeiro fica ao lado do gráfico principal). */
export const ROLE_PANELS: Record<string, Panel[]> = {
  ADM: ['process', 'apprentice', 'contracts'],
  COO: ['classes', 'apprentice', 'interview'],
  DEF: ['process', 'apprentice', 'contracts'],
  DEP: ['apprentice', 'interview', 'process'],
  DEV: ['process', 'apprentice', 'contracts'],
  FIN: ['contracts', 'interview', 'apprentice'],
  JUD: ['process', 'contracts', 'classes'],
  PFR: ['classes', 'apprentice'],
  PTN: ['apprentice', 'contracts'],
  SPM: ['process', 'interview', 'apprentice'],
};

/** Cada indicador do painel vem de uma consulta própria; o perfil diz quais são pedidas e exibidas. */
export type Metric = 'apprentice' | 'partner' | 'classes' | 'interview' | 'process';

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

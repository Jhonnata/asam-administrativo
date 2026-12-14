import { ROLE_METRICS, ROLE_PANELS } from './configs/dashboard.configs';
import { ChartItem } from './models/chart-options.models';
import { Metric } from '@shared/models/dashboard.metrics';
import { DashboardStats } from '@shared/models/dashboard.models';
import { Attention, DashboardAccess, DonutPanel, Kpi, Panel, Shortcut } from './models/dashboard-page.models';
import { donutOption, fmtNum, fmtPct } from './services/chart-options';

const share = (part: number, total: number) => (total > 0 ? part / total : 0);

/** Cartões de indicadores do perfil, na ordem dele. */
export function dashboardKpis(stats: DashboardStats, role: string): Kpi[] {
  const apprentice = stats.apprentice;
  const partner = stats.partner;
  const classes = stats.classes;
  const interview = stats.interview;
  const process = stats.process;
  const cards: Partial<Record<Metric, Kpi>> = {};
  const base = { trend: '', trendDir: 'up' as const, valColor: 'var(--color-ink)' };

  if (apprentice) {
    const total = apprentice.totalApprentices ?? 0;
    const concluded = apprentice.totalConcluded ?? 0;
    cards.apprentice = {
      ...base, id: 'apprentice', label: 'Aprendizes', value: fmtNum(total), icon: 'users', iconBg: '#EEF2FF', iconColor: '#6366F1',
      trend: concluded ? `${fmtPct(share(concluded, total))} concluíram` : '', trendDir: 'up',
      sub: `${fmtNum(apprentice.totalApprenticesFemale)} mulheres · ${fmtNum(apprentice.totalApprenticesMale)} homens`,
    };
  }
  if (partner) {
    const contracts = partner.totalContracts ?? 0;
    const active = partner.activatedContracts ?? 0;
    cards.partner = {
      ...base, id: 'partner', label: 'Empresas parceiras', value: fmtNum(partner.totalPartners), icon: 'building', iconBg: '#E0F2F1', iconColor: '#00897B',
      trend: contracts ? `${fmtPct(share(active, contracts))} ativos` : '', trendDir: share(active, contracts) >= .5 ? 'up' : 'dn',
      sub: `${fmtNum(active)} de ${fmtNum(contracts)} contratos`,
    };
  }
  if (classes) {
    const total = classes.totalClasses ?? 0;
    const running = classes.totalClassesInProgress ?? 0;
    cards.classes = {
      ...base, id: 'classes', label: 'Turmas', value: fmtNum(total), icon: 'calendar', iconBg: '#F5F3FF', iconColor: '#7C3AED',
      trend: running ? `${fmtNum(running)} em andamento` : '', trendDir: 'eq', sub: running ? '' : 'Nenhuma em andamento',
    };
  }
  if (interview) {
    const waiting = interview.totalWaiting ?? 0;
    cards.interview = {
      ...base, id: 'interview', label: 'Entrevistas aguardando', value: fmtNum(waiting), icon: 'chat', iconBg: '#FFFBEB', iconColor: '#D97706',
      valColor: waiting ? 'var(--color-warn)' : 'var(--color-ok)', sub: `de ${fmtNum(interview.totalInterviews)} registradas`,
    };
  }
  if (process) {
    cards.process = {
      ...base, id: 'process', label: 'Processos de triagem', value: fmtNum(process.totalProcess), icon: 'filter', iconBg: '#F0FDF4', iconColor: '#10B981',
      sub: `${fmtNum(process.totalOpenedProcess)} abertos · ${fmtNum(process.totalInProgressProcess)} em andamento`,
    };
  }
  return (ROLE_METRICS[role] ?? []).map(id => cards[id]).filter((card): card is Kpi => !!card);
}

/** Gráfico principal: volume por módulo (só os módulos do perfil). */
export function moduleItems(stats: DashboardStats, role: string): ChartItem[] {
  const allowed = new Set(ROLE_METRICS[role] ?? []);
  const items: [Metric, string, number | undefined, string][] = [
    ['apprentice', 'Aprendizes', stats.apprentice?.totalApprentices, '#6366F1'],
    ['partner', 'Empresas', stats.partner?.totalPartners, '#00897B'],
    ['classes', 'Turmas', stats.classes?.totalClasses, '#7C3AED'],
    ['interview', 'Entrevistas', stats.interview?.totalInterviews, '#F59E0B'],
    ['process', 'Triagens', stats.process?.totalProcess, '#003B71'],
  ];
  return items
    .filter(([id, , value]) => allowed.has(id) && value !== undefined && Number.isFinite(value))
    .map(([, name, value, color]) => ({ name, value: value ?? 0, color }));
}

/** Gráficos de rosca do perfil; os sem dados ficam de fora. */
export function donutPanels(stats: DashboardStats, role: string): DonutPanel[] {
  const apprentice = stats.apprentice;
  const partner = stats.partner;
  const classes = stats.classes;
  const interview = stats.interview;
  const process = stats.process;
  const build = (id: Panel, title: string, sub: string, items: ChartItem[], total: number): DonutPanel | null => {
    const sum = items.reduce((acc, item) => acc + item.value, 0);
    if (!sum) return null;
    return {
      id, title, sub,
      items: items.map(item => ({ ...item, pct: fmtPct(share(item.value, sum)) })),
      option: donutOption(items, fmtNum(total)),
    };
  };
  const all: Record<Panel, () => DonutPanel | null> = {
    process: () => process && build('process', 'Situação da triagem', 'Processos por etapa', [
      { name: 'Abertos', value: process.totalOpenedProcess ?? 0, color: '#003B71' },
      { name: 'Em andamento', value: process.totalInProgressProcess ?? 0, color: '#F59E0B' },
      { name: 'Finalizados', value: process.totalFinishedProcess ?? 0, color: '#00897B' },
    ], process.totalProcess ?? 0),
    apprentice: () => apprentice && build('apprentice', 'Perfil dos aprendizes', 'Distribuição informada no cadastro', [
      { name: 'Mulheres', value: apprentice.totalApprenticesFemale ?? 0, color: '#7C3AED' },
      { name: 'Homens', value: apprentice.totalApprenticesMale ?? 0, color: '#003B71' },
      { name: 'LGBTQIA+', value: apprentice.totalApprenticesLgbt ?? 0, color: '#F59E0B' },
    ], apprentice.totalApprentices ?? 0),
    contracts: () => partner && build('contracts', 'Situação dos contratos', 'Contratos ativos entre os cadastrados', [
      { name: 'Ativos', value: partner.activatedContracts ?? 0, color: '#00897B' },
      { name: 'Sem ativação', value: Math.max(0, (partner.totalContracts ?? 0) - (partner.activatedContracts ?? 0)), color: '#CBD5E1' },
    ], partner.totalContracts ?? 0),
    classes: () => classes && build('classes', 'Situação das turmas', 'Turmas em andamento entre as cadastradas', [
      { name: 'Em andamento', value: classes.totalClassesInProgress ?? 0, color: '#7C3AED' },
      { name: 'Demais turmas', value: Math.max(0, (classes.totalClasses ?? 0) - (classes.totalClassesInProgress ?? 0)), color: '#CBD5E1' },
    ], classes.totalClasses ?? 0),
    interview: () => interview && build('interview', 'Retorno das entrevistas', 'Entrevistas aguardando × com retorno', [
      { name: 'Aguardando retorno', value: interview.totalWaiting ?? 0, color: '#F59E0B' },
      { name: 'Com retorno', value: Math.max(0, (interview.totalInterviews ?? 0) - (interview.totalWaiting ?? 0)), color: '#00897B' },
    ], interview.totalInterviews ?? 0),
  };
  return (ROLE_PANELS[role] ?? []).map(id => all[id]()).filter((panel): panel is DonutPanel => !!panel);
}

export function dashboardShortcuts(can: DashboardAccess): Shortcut[] {
    const list: Shortcut[] = [];
  if (can.selection) list.push({ title: 'Processos de triagem', detail: 'Processos disponíveis para acompanhamento.', route: '/processos-seletivos', icon: 'filter', bg: '#F0FDF4', color: '#10B981' });
  if (can.activeClasses) list.push({ title: 'Turmas em andamento', detail: 'Turmas com aulas acontecendo agora.', route: '/turmas', icon: 'calendar', bg: '#F5F3FF', color: '#7C3AED' });
  if (can.teacherClasses) {
    list.push(
      { title: 'Iniciação ao Mundo do Trabalho', detail: 'Turmas encerradas de iniciação.', route: '/minhas-turmas', queryParams: { tab: 'initial' }, icon: 'academic', bg: '#EEF2FF', color: '#6366F1' },
      { title: 'Formação Continuada', detail: 'Turmas ativas de formação continuada.', route: '/minhas-turmas', queryParams: { tab: 'continuing' }, icon: 'academic', bg: '#E0F2F1', color: '#00897B' },
      { title: 'Aprendizagem Profissional', detail: 'Turmas ativas de aprendizagem.', route: '/minhas-turmas', queryParams: { tab: 'professional' }, icon: 'academic', bg: '#F5F3FF', color: '#7C3AED' },
    );
  }
  if (can.apprentices) list.push({ title: 'Aprendizes', detail: 'Aprendizes vinculados à empresa parceira.', route: '/aprendizes', icon: 'users', bg: '#EEF2FF', color: '#6366F1' });
  return list;
}

/** Pontos de atenção do perfil. */
export function attentionItems(stats: DashboardStats, role: string, can: DashboardAccess): Attention[] {
  const allowed = new Set(ROLE_METRICS[role] ?? []);
    const list: Attention[] = [];
  const interview = stats.interview;
  const process = stats.process;
  const partner = stats.partner;
  const classes = stats.classes;
  const apprentice = stats.apprentice;

  if (allowed.has('interview') && interview?.totalWaiting) {
    list.push({ level: 'warning', text: `${fmtNum(interview.totalWaiting)} entrevista(s) aguardando retorno`, detail: `${fmtPct(share(interview.totalWaiting, interview.totalInterviews ?? 0))} das ${fmtNum(interview.totalInterviews)} registradas`, route: null });
  }
  if (allowed.has('partner') && partner) {
    const inactive = Math.max(0, (partner.totalContracts ?? 0) - (partner.activatedContracts ?? 0));
    if (inactive) list.push({ level: 'warning', text: `${fmtNum(inactive)} contrato(s) sem ativação`, detail: `${fmtNum(partner.activatedContracts)} ativos de ${fmtNum(partner.totalContracts)}`, route: null });
  }
  if (allowed.has('process') && process?.totalOpenedProcess) {
    list.push({ level: 'info', text: `${fmtNum(process.totalOpenedProcess)} processo(s) de triagem aberto(s)`, detail: `${fmtNum(process.totalInProgressProcess)} em andamento · ${fmtNum(process.totalFinishedProcess)} finalizados`, route: can.selection ? '/processos-seletivos' : null });
  }
  if (allowed.has('classes') && classes?.totalClassesInProgress) {
    const route = can.activeClasses ? '/turmas' : can.teacherClasses ? '/minhas-turmas' : null;
    list.push({ level: 'info', text: `${fmtNum(classes.totalClassesInProgress)} turma(s) em andamento`, detail: `de ${fmtNum(classes.totalClasses)} turmas cadastradas`, route, queryParams: can.teacherClasses ? { tab: 'continuing' } : undefined });
  }
  if (allowed.has('apprentice') && apprentice?.totalConcluded) {
    list.push({ level: 'success', text: `${fmtNum(apprentice.totalConcluded)} aprendiz(es) concluíram o programa`, detail: `${fmtPct(share(apprentice.totalConcluded, apprentice.totalApprentices ?? 0))} do total`, route: can.apprentices ? '/aprendizes' : null });
  }
  return list;
}

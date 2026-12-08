import { NgTemplateOutlet } from '@angular/common';
import { tag, ui } from '../../../shared/ui/tw';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgxEchartsDirective } from 'ngx-echarts';
import { ProfileStore } from '../../../shared/states/profile.store';
import { KpiCardComponent } from '../components/kpi-card.component';
import { barOption, ChartItem, donutOption, fmtNum, fmtPct } from '../services/chart-options';
import { DashboardStore } from '../states/dashboard.store';

type Metric = 'apprentice' | 'partner' | 'classes' | 'interview' | 'process';
type Panel = 'process' | 'apprentice' | 'contracts' | 'classes' | 'interview';

interface Kpi {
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

interface DonutPanel {
  id: Panel;
  title: string;
  sub: string;
  items: (ChartItem & { pct: string })[];
  option: ReturnType<typeof donutOption>;
}

interface Attention {
  level: 'warning' | 'info' | 'success';
  text: string;
  detail: string;
  route: string | null;
  queryParams?: Record<string, string>;
}

interface Shortcut {
  title: string;
  detail: string;
  route: string;
  queryParams?: Record<string, string>;
  icon: 'filter' | 'calendar' | 'academic' | 'users';
  bg: string;
  color: string;
}

/** Indicadores exibidos por perfil (ordem = ordem dos cartões). */
const ROLE_METRICS: Record<string, Metric[]> = {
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
const ROLE_PANELS: Record<string, Panel[]> = {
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

const share = (part: number, total: number) => (total > 0 ? part / total : 0);

/** Visão geral: indicadores e gráficos do perfil, sem listagens (as listas ficam nas páginas de acompanhamento). */
@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [NgxEchartsDirective, NgTemplateOutlet, KpiCardComponent, RouterLink],
  templateUrl: './dashboard-page.component.html',
})
export class DashboardPageComponent {
  readonly dashboard = inject(DashboardStore);
  readonly profile = inject(ProfileStore);
  readonly fmtNum = fmtNum;
  readonly ui = ui;
  readonly tag = tag;

  /** Grades do painel (mesmos cortes do layout: 1100px, 1000px, 700px, 640px e 360px). */
  readonly grid3 = 'grid gap-3 mb-3.5 grid-cols-[minmax(0,3fr)_minmax(0,2fr)] max-split:grid-cols-[minmax(0,1fr)] max-md:gap-2.5 max-md:mb-2.5';
  eqGrid(cols: number): string {
    const responsive = cols === 1 ? 'grid-cols-[minmax(0,1fr)]' : 'grid-cols-[repeat(var(--cols,3),minmax(0,1fr))] max-eq:grid-cols-[repeat(2,minmax(0,1fr))] max-one:grid-cols-[minmax(0,1fr)]';
    return `grid gap-3 mb-3.5 ${responsive} max-md:gap-2.5 max-md:mb-2.5`;
  }
  kpiGrid(count: number): string {
    // com mais de 3 indicadores cai para 3 colunas até 1280px; 2 no celular (o último ímpar ocupa a linha); 1 até 360px
    return `grid gap-3 mb-3.5 grid-cols-[repeat(var(--kpi-cols,5),minmax(0,1fr))] ${count > 3 ? 'max-wide:grid-cols-[repeat(3,minmax(0,1fr))]' : ''} max-kpi:grid-cols-[repeat(2,minmax(0,1fr))] max-xxs:grid-cols-[minmax(0,1fr)] max-md:gap-2.5 max-md:mb-2.5 max-md:[&>:last-child:nth-child(odd)]:col-span-full`;
  }
  dot(level: string): string {
    const color: Record<string, string> = { error: 'bg-bad', warning: 'bg-warn', info: 'bg-unip-2', success: 'bg-ok' };
    return `size-2 rounded-full mt-[5px] shrink-0 ${color[level] ?? 'bg-ink-3'}`;
  }

  private readonly metrics = computed(() => new Set(ROLE_METRICS[this.profile.role()] ?? []));

  readonly kpis = computed<Kpi[]>(() => {
    const apprentice = this.dashboard.apprentice();
    const partner = this.dashboard.partner();
    const classes = this.dashboard.classes();
    const interview = this.dashboard.interview();
    const process = this.dashboard.process();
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
    return (ROLE_METRICS[this.profile.role()] ?? []).map(id => cards[id]).filter((card): card is Kpi => !!card);
  });

  /** Gráfico principal: volume por módulo (só os módulos do perfil). */
  readonly moduleItems = computed<ChartItem[]>(() => {
    const allowed = this.metrics();
    const items: [Metric, string, number | undefined, string][] = [
      ['apprentice', 'Aprendizes', this.dashboard.apprentice()?.totalApprentices, '#6366F1'],
      ['partner', 'Empresas', this.dashboard.partner()?.totalPartners, '#00897B'],
      ['classes', 'Turmas', this.dashboard.classes()?.totalClasses, '#7C3AED'],
      ['interview', 'Entrevistas', this.dashboard.interview()?.totalInterviews, '#F59E0B'],
      ['process', 'Triagens', this.dashboard.process()?.totalProcess, '#003B71'],
    ];
    return items
      .filter(([id, , value]) => allowed.has(id) && value !== undefined && Number.isFinite(value))
      .map(([, name, value, color]) => ({ name, value: value ?? 0, color }));
  });
  readonly moduleChart = computed(() => barOption(this.moduleItems()));
  readonly showModuleChart = computed(() => this.moduleItems().length >= 3);

  readonly panels = computed<DonutPanel[]>(() => {
    const apprentice = this.dashboard.apprentice();
    const partner = this.dashboard.partner();
    const classes = this.dashboard.classes();
    const interview = this.dashboard.interview();
    const process = this.dashboard.process();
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
    return (ROLE_PANELS[this.profile.role()] ?? []).map(id => all[id]()).filter((panel): panel is DonutPanel => !!panel);
  });
  readonly mainPanel = computed(() => this.panels()[0] ?? null);
  readonly otherPanels = computed(() => this.panels().slice(1));

  readonly shortcuts = computed<Shortcut[]>(() => {
    const can = this.profile.can();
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
  });

  readonly attention = computed<Attention[]>(() => {
    const allowed = this.metrics();
    const can = this.profile.can();
    const list: Attention[] = [];
    const interview = this.dashboard.interview();
    const process = this.dashboard.process();
    const partner = this.dashboard.partner();
    const classes = this.dashboard.classes();
    const apprentice = this.dashboard.apprentice();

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
  });

  /** Colunas da última linha: gráficos restantes + pontos de atenção. */
  readonly bottomCols = computed(() => this.otherPanels().length + 1);

  levelLabel(level: Attention['level']): string {
    return level === 'warning' ? 'Atenção' : level === 'success' ? 'Concluído' : 'Acompanhar';
  }

  reload(): void { void this.dashboard.load(); }
}

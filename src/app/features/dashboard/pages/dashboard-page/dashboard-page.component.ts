import { NgTemplateOutlet } from '@angular/common';
import { tag, ui } from '../../../../shared/ui/tw';
import { Component, computed, effect, inject, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgxEchartsDirective } from 'ngx-echarts';
import { ProfileStore } from '../../../../shared/states/profile.store';
import { ROLE_METRICS } from '../../configs/dashboard.configs';
import { attentionItems, dashboardKpis, dashboardShortcuts, donutPanels, moduleItems } from '../../dashboard.utils';
import { KpiCardComponent } from '../../components/kpi-card/kpi-card.component';
import { barOption, fmtNum } from '../../services/chart-options';
import { DashboardStore } from '../../states/dashboard.store';
import { Attention } from '../../models/dashboard-page.models';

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

  /** O painel busca os indicadores do perfil ao abrir e quando o perfil muda. */
  constructor() {
    effect(() => {
      const metrics = ROLE_METRICS[this.profile.role()] ?? [];
      untracked(() => void this.dashboard.load(metrics));
    });
  }

  private readonly stats = computed(() => ({
    apprentice: this.dashboard.apprentice(), partner: this.dashboard.partner(), classes: this.dashboard.classes(),
    interview: this.dashboard.interview(), process: this.dashboard.process(),
  }));

  readonly kpis = computed(() => dashboardKpis(this.stats(), this.profile.role()));
  readonly moduleItems = computed(() => moduleItems(this.stats(), this.profile.role()));
  readonly moduleChart = computed(() => barOption(this.moduleItems()));
  readonly showModuleChart = computed(() => this.moduleItems().length >= 3);
  readonly panels = computed(() => donutPanels(this.stats(), this.profile.role()));
  readonly mainPanel = computed(() => this.panels()[0] ?? null);
  readonly otherPanels = computed(() => this.panels().slice(1));
  readonly shortcuts = computed(() => dashboardShortcuts(this.profile.can()));
  readonly attention = computed(() => attentionItems(this.stats(), this.profile.role(), this.profile.can()));

  /** Colunas da última linha: gráficos restantes + pontos de atenção. */
  readonly bottomCols = computed(() => this.otherPanels().length + 1);

  levelLabel(level: Attention['level']): string {
    return level === 'warning' ? 'Atenção' : level === 'success' ? 'Concluído' : 'Acompanhar';
  }

  reload(): void { void this.dashboard.reload(); }
}

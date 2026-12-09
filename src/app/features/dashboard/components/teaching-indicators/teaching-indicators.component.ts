import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectBox } from '@algures/components';
import { NgxEchartsDirective } from 'ngx-echarts';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../../../core/api-url';
import { camelData } from '../../../../core/case';
import { apiErrorMessage } from '../../../../core/api-error';
import { ThemeService } from '../../../../shared/services/theme.service';
import { LayoutPreferencesStore } from '../../../../shared/layouts/admin/states/layout-preferences.store';
import { tag, ui } from '../../../../shared/ui/tw';
import { TeachingIndicators, TeachingYear } from '../../models/teaching-indicators.models';
import { fmtNum } from '../../services/chart-options';
import { CHART_PALETTES, compareBarOption } from '../../services/teaching-chart-options';
import { KpiCardComponent } from '../kpi-card/kpi-card.component';

type MonthSeries = 'started' | 'ended' | 'active';

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
/** Primeiro ano com dados no sistema (a API compara com o anterior). */
const FIRST_YEAR = 2010;
const PREVIOUS_COLOR = { light: '#b9c6d6', dark: '#4a5668' };

const sum = (values: (number | null)[], upTo: number) => values.slice(0, upTo).reduce<number>((acc, value) => acc + (value ?? 0), 0);

/**
 * "Indicadores de ensino" do painel (o relatório de dados e indicadores): contratos mês a mês,
 * motivos de encerramento, gênero, idade e ausências, sempre comparando o ano escolhido com o anterior.
 */
@Component({
  selector: 'app-teaching-indicators',
  standalone: true,
  imports: [NgxEchartsDirective, FormsModule, SelectBox, KpiCardComponent],
  host: { class: 'block' },
  template: `
    <section class="mb-3.5 max-md:mb-2.5" aria-labelledby="teaching-title" data-testid="teaching-indicators">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div class="min-w-0">
          <h3 id="teaching-title" class="m-0 text-[15px] font-bold text-ink">{{ year() }} comparado a {{ year() - 1 }}</h3>
          <p class="mt-0.5 mb-0 text-[11.5px] text-ink-3">
            Contratos de aprendizagem, perfil dos contratados e ausências@if (data(); as d) { · atualizado às {{ time(d.generatedAt) }}}
          </p>
        </div>
        @defer (on immediate) {
          <alg-select-box class="block w-[150px] shrink-0 max-md:w-full" label="Ano" mode="floating-label" size="sm" dropdown-parent="body" [allow-clear]="false"
                          [data]="years" field-value="id" field-text="text" [ngModel]="year()" (ngModelChange)="setYear($event)" data-testid="teaching-year" />
        } @placeholder {
          <div class="h-9 w-[150px] rounded-[8px] border border-line bg-card" aria-hidden="true"></div>
        }
      </div>

      @if (error(); as message) {
        <div [class]="ui.warning" role="alert"><span>{{ message }}</span><button type="button" [class]="ui.btnOutline" (click)="load()">Tentar de novo</button></div>
      } @else if (!data()) {
        <div [class]="ui.card"><div [class]="ui.state" role="status"><div [class]="ui.spinner"></div><p>Calculando indicadores…</p></div></div>
      } @else {
        <div class="grid gap-3 mb-3 grid-cols-[repeat(4,minmax(0,1fr))] max-wide:grid-cols-[repeat(2,minmax(0,1fr))] max-xxs:grid-cols-[minmax(0,1fr)] max-md:gap-2.5" [class.opacity-60]="loading()">
          @for (kpi of kpis(); track kpi.label) {
            <app-kpi-card [label]="kpi.label" [value]="kpi.value" [sub]="kpi.sub" [trend]="kpi.trend" [trendDir]="kpi.dir" [icon]="kpi.icon" [iconBg]="kpi.bg" [iconColor]="kpi.color" />
          }
        </div>

        <section [class]="ui.card" class="mb-3">
          <div [class]="ui.cardHead">
            <div><div [class]="ui.cardTitle">Contratos de aprendizagem por mês</div><div [class]="ui.cardSub">{{ monthHint() }}</div></div>
            <div class="flex gap-1 p-0.5 rounded-[8px] bg-chip" role="group" aria-label="Série do gráfico">
              @for (option of monthOptions; track option.id) {
                <button type="button" class="px-2.5 py-1 rounded-[6px] border-0 bg-transparent text-ink-2 text-[11.5px] font-medium cursor-pointer aria-pressed:bg-card aria-pressed:text-ink aria-pressed:shadow-[0_1px_2px_rgba(15,23,42,.12)]"
                        [attr.aria-pressed]="monthSeries() === option.id" (click)="monthSeries.set(option.id)" [attr.data-testid]="'teaching-months-' + option.id">{{ option.text }}</button>
              }
            </div>
          </div>
          <div [class]="ui.cardBody"><div echarts [options]="monthChart()" class="h-[260px]" data-testid="teaching-month-chart"></div></div>
        </section>

        <div class="grid gap-3 mb-3 grid-cols-[minmax(0,3fr)_minmax(0,2fr)] max-split:grid-cols-[minmax(0,1fr)] max-md:gap-2.5">
          <section [class]="ui.card">
            <div [class]="ui.cardHead"><div><div [class]="ui.cardTitle">Motivos de encerramento</div><div [class]="ui.cardSub">Contratos encerrados no ano, pela situação final</div></div></div>
            <div [class]="ui.cardBody"><div echarts [options]="reasonsChart()" class="h-[260px]"></div></div>
          </section>
          <section [class]="ui.card">
            <div [class]="ui.cardHead"><div><div [class]="ui.cardTitle">Ausências por módulo</div><div [class]="ui.cardSub">Aprendizagem profissional (DPP e Empregabilidade)</div></div></div>
            <div [class]="ui.cardBody"><div echarts [options]="modulesChart()" class="h-[260px]"></div></div>
          </section>
        </div>

        <div class="grid gap-3 grid-cols-[minmax(0,2fr)_minmax(0,3fr)_minmax(0,3fr)] max-wide:grid-cols-[repeat(2,minmax(0,1fr))] max-one:grid-cols-[minmax(0,1fr)] max-md:gap-2.5">
          <section [class]="ui.card">
            <div [class]="ui.cardHead"><div><div [class]="ui.cardTitle">Gênero</div><div [class]="ui.cardSub">Contratados no ano</div></div></div>
            <div [class]="ui.cardBody"><div echarts [options]="genderChart()" class="h-[240px]"></div></div>
          </section>
          <section [class]="ui.card">
            <div [class]="ui.cardHead"><div><div [class]="ui.cardTitle">Idade</div><div [class]="ui.cardSub">No início do contrato</div></div></div>
            <div [class]="ui.cardBody"><div echarts [options]="ageChart()" class="h-[240px]"></div></div>
          </section>
          <section [class]="ui.card" class="max-wide:col-span-full">
            <div [class]="ui.cardHead">
              <div><div [class]="ui.cardTitle">Ausências na Iniciação</div><div [class]="ui.cardSub">Iniciação ao Mundo do Trabalho, por turma ({{ year() }})</div></div>
              <span [class]="tag('n')">{{ fmtNum(initiationTotal()) }}</span>
            </div>
            <div [class]="ui.cardBody">
              @if (data()!.current.initiationAbsences.length) {
                <div echarts [options]="initiationChart()" class="h-[240px]"></div>
              } @else {
                <div [class]="ui.empty">Nenhuma ausência registrada nas turmas de Iniciação em {{ year() }}.</div>
              }
            </div>
          </section>
        </div>
      }
    </section>
  `,
})
export class TeachingIndicatorsComponent {
  private readonly http = inject(HttpClient);
  private readonly theme = inject(ThemeService);
  private readonly prefs = inject(LayoutPreferencesStore);
  readonly ui = ui;
  readonly tag = tag;
  readonly fmtNum = fmtNum;

  readonly years = Array.from({ length: new Date().getFullYear() - FIRST_YEAR + 1 }, (_, index) => {
    const year = new Date().getFullYear() - index;
    return { id: year, text: String(year) };
  });
  readonly year = signal(new Date().getFullYear());
  readonly data = signal<TeachingIndicators | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly monthSeries = signal<MonthSeries>('started');
  readonly monthOptions: { id: MonthSeries; text: string }[] = [
    { id: 'started', text: 'Iniciados' }, { id: 'ended', text: 'Encerrados' }, { id: 'active', text: 'Ativos' },
  ];

  private request = 0;

  constructor() { void this.load(); }

  setYear(value: number | string | null): void {
    const year = Number(value);
    if (!year || year === this.year()) return;
    this.year.set(year);
    void this.load();
  }

  async load(): Promise<void> {
    const current = ++this.request;
    this.loading.set(true);
    this.error.set('');
    try {
      const body = await firstValueFrom(this.http.get<{ data: unknown }>(apiUrl('reports/teaching-indicators'), { params: { year: this.year() } }));
      if (current === this.request) this.data.set(camelData<TeachingIndicators>(body));
    } catch (error: unknown) {
      if (current === this.request) this.error.set(apiErrorMessage(error));
    } finally {
      if (current === this.request) this.loading.set(false);
    }
  }

  time(iso: string): string { return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }

  /** Meses do ano escolhido que já começaram (o anterior é comparado no mesmo período). */
  private readonly elapsed = computed(() => {
    const months = this.data()?.current.startedByMonth ?? [];
    return months.filter(value => value !== null).length;
  });

  private readonly colors = computed(() => {
    const mode = this.theme.theme();
    return { palette: CHART_PALETTES[mode], current: this.prefs.accent()[mode][0], previous: PREVIOUS_COLOR[mode] };
  });

  readonly kpis = computed(() => {
    const data = this.data();
    if (!data) return [];
    const { current, previous } = data;
    const months = this.elapsed();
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
  });

  readonly monthHint = computed(() => ({
    started: 'Contratos iniciados em cada mês',
    ended: 'Contratos encerrados em cada mês',
    active: 'Contratos em vigor em algum dia do mês',
  })[this.monthSeries()]);

  readonly monthChart = computed(() => {
    const data = this.data();
    if (!data) return {};
    const key = ({ started: 'startedByMonth', ended: 'endedByMonth', active: 'activeByMonth' } as const)[this.monthSeries()];
    const { palette, current, previous } = this.colors();
    return compareBarOption(MONTHS, [
      { name: String(data.previousYear), data: data.previous[key], color: previous },
      { name: String(data.year), data: data.current[key], color: current },
    ], palette);
  });

  readonly reasonsChart = computed(() => this.compare(year => year.endReasons.map(reason => ({ label: reason.label, total: reason.total })), true));
  readonly modulesChart = computed(() => this.compare(year => year.absencesByModule.map(module => ({ label: module.label, total: module.total }))));
  readonly genderChart = computed(() => this.compare(year => year.gender.map(gender => ({ label: gender.label, total: gender.total }))));

  readonly ageChart = computed(() => {
    const data = this.data();
    if (!data) return {};
    const ages = [...new Set([...data.previous.age, ...data.current.age].map(row => row.age))].sort((a, b) => a - b);
    const values = (year: TeachingYear) => ages.map(age => year.age.find(row => row.age === age)?.total ?? 0);
    const { palette, current, previous } = this.colors();
    return compareBarOption(ages.map(age => `${age} anos`), [
      { name: String(data.previousYear), data: values(data.previous), color: previous },
      { name: String(data.year), data: values(data.current), color: current },
    ], palette);
  });

  readonly initiationTotal = computed(() => (this.data()?.current.initiationAbsences ?? []).reduce((acc, row) => acc + row.total, 0));

  readonly initiationChart = computed(() => {
    const data = this.data();
    if (!data) return {};
    const { palette, current } = this.colors();
    const rows = data.current.initiationAbsences;
    return compareBarOption(rows.map(row => `${row.class}ª`), [{ name: String(data.year), data: rows.map(row => row.total), color: current }], palette);
  });

  /** Mesmas categorias nos dois anos, na ordem que a API manda. */
  private compare(rows: (year: TeachingYear) => { label: string; total: number }[], horizontal = false) {
    const data = this.data();
    if (!data) return {};
    const now = rows(data.current);
    const before = rows(data.previous);
    const { palette, current, previous } = this.colors();
    return compareBarOption(now.map(row => row.label), [
      { name: String(data.previousYear), data: now.map(row => before.find(other => other.label === row.label)?.total ?? 0), color: previous },
      { name: String(data.year), data: now.map(row => row.total), color: current },
    ], palette, horizontal);
  }
}

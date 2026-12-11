import { Component, computed, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectBox } from '@algures/components';
import { NgxEchartsDirective } from 'ngx-echarts';
import { LayoutPreferencesStore } from '../../../../shared/layouts/admin/states/layout-preferences.store';
import { ThemeService } from '../../../../shared/services/theme.service';
import { tag, ui } from '../../../../shared/ui/tw';
import { MONTH_SERIES_HINTS, MONTH_SERIES_OPTIONS, PREVIOUS_COLOR, YEAR_OPTIONS } from '../../configs/teaching-indicators.configs';
import { MonthSeries, TeachingColors, TeachingIndicators } from '../../models/teaching-indicators.models';
import { fmtNum } from '../../services/chart-options';
import { CHART_PALETTES } from '../../services/teaching-chart-options';
import { ageChart, compareChart, initiationChart, monthChart, teachingKpis } from '../../teaching-indicators.utils';
import { KpiCardComponent } from '../kpi-card/kpi-card.component';

/**
 * "Indicadores de ensino" do painel (o relatório de dados e indicadores): contratos mês a mês,
 * motivos de encerramento, gênero, idade e ausências, sempre comparando o ano escolhido com o anterior.
 */
@Component({
  selector: 'app-teaching-indicators',
  standalone: true,
  imports: [NgxEchartsDirective, FormsModule, SelectBox, KpiCardComponent],
  host: { class: 'block' },
  templateUrl: './teaching-indicators.component.html',
})
export class TeachingIndicatorsComponent {
  readonly year = input.required<number>();
  readonly data = input<TeachingIndicators | null>(null);
  readonly loading = input(false);
  readonly error = input('');
  readonly monthSeries = input<MonthSeries>('started');
  readonly yearChange = output<number | string | null>();
  readonly monthSeriesChange = output<MonthSeries>();
  readonly retry = output<void>();

  private readonly theme = inject(ThemeService);
  private readonly prefs = inject(LayoutPreferencesStore);
  readonly ui = ui;
  readonly tag = tag;
  readonly fmtNum = fmtNum;
  readonly years = YEAR_OPTIONS;
  readonly monthOptions = MONTH_SERIES_OPTIONS;

  time(iso: string): string { return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }

  private readonly colors = computed<TeachingColors>(() => {
    const mode = this.theme.theme();
    return { palette: CHART_PALETTES[mode], current: this.prefs.accent()[mode][0], previous: PREVIOUS_COLOR[mode] };
  });

  readonly kpis = computed(() => { const data = this.data(); return data ? teachingKpis(data) : []; });
  readonly monthHint = computed(() => MONTH_SERIES_HINTS[this.monthSeries()]);
  readonly monthChart = computed(() => { const data = this.data(); return data ? monthChart(data, this.monthSeries(), this.colors()) : {}; });
  readonly reasonsChart = computed(() => { const data = this.data(); return data ? compareChart(data, year => year.endReasons, this.colors(), true) : {}; });
  readonly modulesChart = computed(() => { const data = this.data(); return data ? compareChart(data, year => year.absencesByModule, this.colors()) : {}; });
  readonly genderChart = computed(() => { const data = this.data(); return data ? compareChart(data, year => year.gender, this.colors()) : {}; });
  readonly ageChart = computed(() => { const data = this.data(); return data ? ageChart(data, this.colors()) : {}; });
  readonly initiationTotal = computed(() => (this.data()?.current.initiationAbsences ?? []).reduce((acc, row) => acc + row.total, 0));
  readonly initiationChart = computed(() => { const data = this.data(); return data ? initiationChart(data, this.colors()) : {}; });
}

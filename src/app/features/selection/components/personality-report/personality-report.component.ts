import { Component, computed, inject, input, OnInit } from '@angular/core';
import { AsideService } from '@algures/components';
import { shortDate } from '@core/utils/format';
import { PublicId } from '@core/utils/public-id';
import { CopyButtonComponent } from '@shared/components/copy-button/copy-button.component';
import { ui } from '@shared/ui/tw';
import { Axis, FactorScore } from '../../models/personality-report.models';
import { printPersonalityReport } from '../../selection-exports';
import { PersonalityReportStore } from '../../states/personality-report.store';
import { AiInterpretationNoteComponent } from '../ai-interpretation-note/ai-interpretation-note.component';
import { BigFiveChartComponent } from '../big-five-chart/big-five-chart.component';
import { MbtiChartComponent } from '../mbti-chart/mbti-chart.component';

/**
 * Relatório de um teste de personalidade do inscrito (Big Five ou MBTI), em painel lateral: o gráfico próprio de cada
 * teste, a leitura do perfil, perguntas para a entrevista e o que foi respondido.
 */
@Component({
  selector: 'app-personality-report',
  standalone: true,
  imports: [AiInterpretationNoteComponent, BigFiveChartComponent, MbtiChartComponent, CopyButtonComponent],
  providers: [PersonalityReportStore],
  templateUrl: './personality-report.component.html',
})
export class PersonalityReportComponent implements OnInit {
  readonly ui = ui;
  readonly caption = 'm-0 text-[10.5px] font-semibold uppercase tracking-[.045em] text-ink-3';
  readonly print = printPersonalityReport;

  readonly processId = input.required<PublicId>();
  readonly number = input.required<string>();
  readonly test = input.required<string>();

  private readonly store = inject(PersonalityReportStore);
  private readonly aside = inject(AsideService);

  readonly report = this.store.report;
  readonly loading = this.store.loading;
  readonly error = this.store.error;

  readonly factors = computed(() => this.report()?.test.type === 'BigFive' ? this.report()!.dimensions as FactorScore[] : null);
  readonly axes = computed(() => this.report()?.test.type === 'MBTI' ? this.report()!.dimensions as Axis[] : null);
  readonly habits = computed(() => {
    const reading = this.report()?.interpretation;
    return [
      { label: 'No trabalho', text: reading?.work_style }, { label: 'Na comunicação', text: reading?.communication }, { label: 'Ambiente', text: reading?.environment },
    ].filter(item => !!item.text);
  });

  ngOnInit(): void { void this.store.load(this.processId(), this.number(), this.test()); }

  date(value: string | null): string { return value ? shortDate(value) : '—'; }
  close(): void { this.aside.close('custom'); }
}

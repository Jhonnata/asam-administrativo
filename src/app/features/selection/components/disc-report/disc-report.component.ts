import { Component, computed, inject, input } from '@angular/core';
import { AsideService } from '@algures/components';
import { shortDate } from '@core/utils/format';
import { ui } from '@shared/ui/tw';
import { SubscriberPersonality } from '../../models/subscriber-profile.models';
import { printPersonality } from '../../selection-exports';
import { AiInterpretationNoteComponent } from '../ai-interpretation-note/ai-interpretation-note.component';
import { DiscChartComponent } from '../disc-chart/disc-chart.component';

/**
 * Resultado do teste DISC do inscrito, em painel lateral próprio (como o relatório do Big Five e do MBTI): só as
 * informações do teste, com o gráfico dos quatro fatores, as combinações, a leitura de cada perfil e o PDF.
 */
@Component({
  selector: 'app-disc-report',
  standalone: true,
  imports: [DiscChartComponent, AiInterpretationNoteComponent],
  templateUrl: './disc-report.component.html',
})
export class DiscReportComponent {
  readonly ui = ui;

  readonly candidate = input.required<string>();
  readonly test = input.required<SubscriberPersonality>();

  private readonly aside = inject(AsideService);

  /** Sem médias (teste não concluído) não há o que desenhar. */
  readonly averages = computed(() => {
    const averages = this.test().result?.averages;
    return averages && !Array.isArray(averages) && Object.keys(averages).length ? averages as Record<string, number | string> : null;
  });
  readonly combinations = computed(() => {
    const combinations = this.test().result?.combinations;
    return combinations && !Array.isArray(combinations) ? combinations as Record<string, number | string> : null;
  });

  date(value: string | null): string { return value ? shortDate(value) : '—'; }
  print(): void { printPersonality(this.candidate(), this.test()); }
  close(): void { this.aside.close('custom'); }
}

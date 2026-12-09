import { ChangeDetectorRef, Component, inject, input, OnInit, signal } from '@angular/core';
import { AsideService } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';

type Row = Record<string, any>;

/**
 * Boletim do aprendiz na turma (`classes/{id}/subscriber/{ap}/reportCard` do legado): frequência geral e, por
 * atividade socioeducativa, média, desempenho, conceito, presença e faltas, com as avaliações.
 */
@Component({
  selector: 'app-subscriber-report-card',
  standalone: true,
  template: `
    <div [class]="ui.asideBody" data-testid="subscriber-report-card">
      @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
      @if (card(); as data) {
        <div class="grid grid-cols-2 gap-3 md:grid-cols-4">
          <div><div class="text-[10px] font-semibold uppercase text-ink-3">Presença</div><div class="text-[18px] text-ink">{{ percent(data['frequency']?.average_attended) }}</div></div>
          <div><div class="text-[10px] font-semibold uppercase text-ink-3">Faltas</div><div class="text-[18px] text-ink">{{ percent(data['frequency']?.average_absent) }}</div></div>
          <div><div class="text-[10px] font-semibold uppercase text-ink-3">Listas</div><div class="text-[18px] text-ink">{{ data['frequency']?.total_sheets ?? 0 }}</div></div>
          <div><div class="text-[10px] font-semibold uppercase text-ink-3">Carga cumprida</div><div class="text-[18px] text-ink">{{ data['frequency']?.workload_hours ?? 0 }}h</div></div>
        </div>
        <table class="w-full border-collapse text-[12.5px]">
          <thead>
            <tr class="text-left text-[10.5px] uppercase tracking-[.04em] text-ink-3">
              <th class="py-2 pr-2">Atividade Socioeducativa</th><th class="py-2 text-center">Média</th><th class="py-2 text-center">Desempenho</th>
              <th class="py-2 text-center">Conceito</th><th class="py-2 text-center">Presença</th><th class="py-2 text-center">Faltas</th>
            </tr>
          </thead>
          <tbody>
            @for (room of data['classrooms'] ?? []; track room['classroom_id']) {
              <tr class="border-t border-line">
                <td class="py-2 pr-2 text-ink">{{ room['subject_name'] }}
                  @for (exam of room['exams'] ?? []; track $index) {<span class="block text-[11px] text-ink-3">{{ exam['name'] }}: {{ exam['score'] ?? '—' }}</span>}
                </td>
                <td class="py-2 text-center font-semibold">{{ room['average'] }}</td>
                <td class="py-2 text-center">{{ percent(room['performance']) }}</td>
                <td class="py-2 text-center">{{ room['concept']?.abbreviation ?? room['concept']?.name ?? '—' }}</td>
                <td class="py-2 text-center">{{ percent(room['average_attended']) }}</td>
                <td class="py-2 text-center">{{ percent(room['average_absent']) }}</td>
              </tr>
            } @empty {<tr><td colspan="6" class="py-6 text-center text-ink-3">Nenhuma atividade socioeducativa.</td></tr>}
          </tbody>
        </table>
      } @else if (!error()) {<div [class]="ui.state"><div [class]="ui.spinner"></div>Carregando…</div>}
    </div>
    <div [class]="ui.asideFooter"><button type="button" [class]="ui.btnOutline" (click)="aside.close('custom')">Voltar</button></div>
  `,
})
export class SubscriberReportCardComponent implements OnInit {
  readonly ui = ui;
  readonly classId = input.required<number>();
  readonly apprenticeId = input.required<number>();
  readonly aside = inject(AsideService);
  private readonly api = inject(ApiResource);
  private readonly changes = inject(ChangeDetectorRef);
  readonly card = signal<Row | null>(null);
  readonly error = signal<string | null>(null);

  percent(value: unknown): string { return value === null || value === undefined ? '—' : `${Number(value).toFixed(2)}%`; }

  async ngOnInit(): Promise<void> {
    try {
      this.card.set(await this.api.get<Row>(`classes/${this.classId()}/subscribers/${this.apprenticeId()}/report-card`));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
    this.changes.markForCheck();
  }
}

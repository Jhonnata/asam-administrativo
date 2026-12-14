import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { Component, input, output, signal, viewChild } from '@angular/core';
import { initials, shortDate } from '@core/utils/format';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '@shared/components/grid-table';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { tag, ui } from '@shared/ui/tw';
import { ABSENCE_TABLE_KEY, ABSENCE_TAGS, CONTRACT_STATUS_NAMES, tagColor } from '../../configs/absences.configs';
import { AbsenceRow } from '../../models/absences.models';

/** Tabela das faltas: mostra as linhas e avisa o que se pediu para alterar (etiqueta, justificativa ou observação). */
@Component({
  selector: 'app-absence-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, CdkOverlayOrigin, CdkConnectedOverlay],
  templateUrl: './absence-table.component.html',
})
export class AbsenceTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly canWrite = input(false);

  readonly tagged = output<{ row: AbsenceRow; tag: string | null }>();
  readonly justify = output<AbsenceRow>();
  readonly annotate = output<AbsenceRow>();

  readonly ui = ui;
  readonly tag = tag;
  readonly tags = ABSENCE_TAGS;
  readonly tagColor = tagColor;
  readonly initials = initials;
  readonly shortDate = shortDate;
  readonly statuses = CONTRACT_STATUS_NAMES;
  readonly tableKey = ABSENCE_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(ABSENCE_TABLE_KEY);
  /** Linha com a paleta de etiquetas aberta. */
  readonly palette = signal<string | null>(null);
  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }

  key(row: AbsenceRow): string {
    return `${row.sheet_id}-${row.apprentice.id}`;
  }

  interviews(row: AbsenceRow): string {
    return row.interviews.map(item => `Assunto: ${item.subject ?? '—'}\nEmpresa: ${item.partner ?? '—'}\nData: ${shortDate(item.attendance_date, true)}`).join('\n\n');
  }

  choose(row: AbsenceRow, value: string | null): void {
    this.palette.set(null);
    this.tagged.emit({ row, tag: value });
  }
}

import { Component, input, output, viewChild } from '@angular/core';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '@shared/components/grid-table';
import { RowActionsComponent } from '@shared/components/row-actions/row-actions.component';
import { tag, ui } from '@shared/ui/tw';
import { OCCURRENCE_TABLE_KEY } from '../../configs/occurrence.configs';
import { Occurrence, OccurrencePermissions } from '../../models/occurrence.models';
import { shortDate } from '@core/utils/format';
import { plainText } from '@shared/records/records.utils';
/** Tabela de Ocorrências: mostra a lista e avisa o que a pessoa pediu para fazer em cada linha. */
@Component({
  selector: 'app-occurrence-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, RowActionsComponent],
  templateUrl: './occurrence-table.component.html',
})
export class OccurrenceTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<OccurrencePermissions>();

  readonly edit = output<Occurrence>();
  readonly remove = output<Occurrence>();
  readonly restore = output<Occurrence>();
  /** Alteração feita na própria célula, já gravada. */
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly tableKey = OCCURRENCE_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(OCCURRENCE_TABLE_KEY);
  readonly date = (value: string | null, time = false): string => (value ? shortDate(value, time) : '—');
  readonly plain = plainText;

  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

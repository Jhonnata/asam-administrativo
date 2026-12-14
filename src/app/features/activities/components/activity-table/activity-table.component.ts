import { Component, input, output, viewChild } from '@angular/core';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '@shared/components/grid-table';
import { RowActionsComponent } from '@shared/components/row-actions/row-actions.component';
import { tag, ui } from '@shared/ui/tw';
import { ACTIVITY_TABLE_KEY } from '../../configs/activity.configs';
import { Activity, ActivityPermissions } from '../../models/activity.models';
import { shortDate } from '@core/utils/format';
import { plainText } from '@shared/records/records.utils';
/** Tabela de Atividades socioeducativas: mostra a lista e avisa o que a pessoa pediu para fazer em cada linha. */
@Component({
  selector: 'app-activity-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, RowActionsComponent],
  templateUrl: './activity-table.component.html',
})
export class ActivityTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<ActivityPermissions>();

  readonly edit = output<Activity>();
  readonly remove = output<Activity>();
  readonly restore = output<Activity>();
  /** Alteração feita na própria célula, já gravada. */
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly tableKey = ACTIVITY_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(ACTIVITY_TABLE_KEY);
  readonly date = (value: string | null, time = false): string => (value ? shortDate(value, time) : '—');
  readonly plain = plainText;

  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

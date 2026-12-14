import { Component, input, output, viewChild } from '@angular/core';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '@shared/components/grid-table';
import { RowActionsComponent } from '@shared/components/row-actions/row-actions.component';
import { tag, ui } from '@shared/ui/tw';
import { CLASSIFICATION_TABLE_KEY } from '../../configs/classification.configs';
import { Classification, ClassificationPermissions } from '../../models/classification.models';
import { shortDate } from '@core/utils/format';
/** Tabela de Classificações: mostra a lista e avisa o que a pessoa pediu para fazer em cada linha. */
@Component({
  selector: 'app-classification-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, RowActionsComponent],
  templateUrl: './classification-table.component.html',
})
export class ClassificationTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<ClassificationPermissions>();

  readonly edit = output<Classification>();
  readonly remove = output<Classification>();
  readonly restore = output<Classification>();
  /** Alteração feita na própria célula, já gravada. */
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly tableKey = CLASSIFICATION_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(CLASSIFICATION_TABLE_KEY);
  readonly date = (value: string | null, time = false): string => (value ? shortDate(value, time) : '—');

  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

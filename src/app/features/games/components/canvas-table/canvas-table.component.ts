import { Component, input, output, viewChild } from '@angular/core';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '@shared/components/grid-table';
import { RowActionsComponent } from '@shared/components/row-actions/row-actions.component';
import { tag, ui } from '@shared/ui/tw';
import { CANVAS_TABLE_KEY } from '../../configs/canvas.configs';
import { CanvasItem, CanvasItemPermissions } from '../../models/canvas.models';
import { shortDate } from '@core/utils/format';
/** Tabela de Canvas: mostra a lista e avisa o que a pessoa pediu para fazer em cada linha. */
@Component({
  selector: 'app-canvas-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, RowActionsComponent],
  templateUrl: './canvas-table.component.html',
})
export class CanvasItemTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<CanvasItemPermissions>();

  readonly edit = output<CanvasItem>();
  readonly remove = output<CanvasItem>();
  readonly restore = output<CanvasItem>();
  /** Alteração feita na própria célula, já gravada. */
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly tableKey = CANVAS_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(CANVAS_TABLE_KEY);
  readonly date = (value: string | null, time = false): string => (value ? shortDate(value, time) : '—');
  readonly works = output<CanvasItem>();

  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

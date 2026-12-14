import { Component, input, output, viewChild } from '@angular/core';
import { GridRemoteConfig, GridTableComponent, NGridColumn } from '@shared/components/grid-table';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { ui } from '@shared/ui/tw';
import { ICON_BLOCK_COLUMNS, ICON_BLOCK_TABLE_KEY } from '../../configs/icon-blocks.configs';
import { IconBlock } from '../../models/site.models';

@Component({
  selector: 'app-icon-block-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn],
  templateUrl: './icon-block-table.component.html',
})
export class IconBlockTableComponent {
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<{ update: boolean; delete: boolean }>();

  readonly edit = output<IconBlock>();
  readonly remove = output<IconBlock>();
  readonly changed = output<string>();

  readonly ui = ui;
  readonly columns = ICON_BLOCK_COLUMNS;
  readonly tableKey = ICON_BLOCK_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(ICON_BLOCK_TABLE_KEY);
  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

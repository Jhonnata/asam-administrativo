import { Component, input, output, viewChild } from '@angular/core';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '@shared/components/grid-table';
import { RowActionsComponent } from '@shared/components/row-actions/row-actions.component';
import { tag, ui } from '@shared/ui/tw';
import { GAME_LIST_TABLE_KEY } from '../../configs/game-list.configs';
import { GameItem, GameItemPermissions } from '../../models/game-list.models';
import { shortDate } from '@core/utils/format';
/** Tabela de Jogos: mostra a lista e avisa o que a pessoa pediu para fazer em cada linha. */
@Component({
  selector: 'app-game-list-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, RowActionsComponent],
  templateUrl: './game-list-table.component.html',
})
export class GameItemTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<GameItemPermissions>();

  readonly edit = output<GameItem>();
  readonly remove = output<GameItem>();
  readonly restore = output<GameItem>();
  /** Alteração feita na própria célula, já gravada. */
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly tableKey = GAME_LIST_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(GAME_LIST_TABLE_KEY);
  readonly date = (value: string | null, time = false): string => (value ? shortDate(value, time) : '—');
  readonly details = output<GameItem>();

  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

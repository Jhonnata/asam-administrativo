import { Component, input, output, viewChild } from '@angular/core';
import { SafeHtmlPipe } from '@algures/components';
import { gridPreferencesUrl } from '../../../../core/grid-comments';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '../../../../shared/components/grid-table';
import { ROW_ICONS } from '../../../../shared/components/row-icons';
import { tag, ui } from '../../../../shared/ui/tw';
import { ApiUser } from '../../../auth/models/auth.models';
import { USER_TABLE_KEY, USER_TYPES } from '../../configs/users.configs';
import { UsersPermissions } from '../../models/users.models';

/** Tabela de usuários: mostra a lista e avisa o que a pessoa pediu para fazer em cada linha. */
@Component({
  selector: 'app-user-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, SafeHtmlPipe],
  templateUrl: './user-table.component.html',
})
export class UserTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<UsersPermissions>();
  readonly employeeNames = input.required<Record<string, string>>();
  readonly selfId = input<ApiUser['id'] | null>(null);

  readonly edit = output<ApiUser>();
  readonly remove = output<ApiUser>();
  readonly restore = output<ApiUser>();
  readonly access = output<ApiUser>();
  /** Alteração feita na própria célula (nome ou situação), já gravada. */
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly icons = ROW_ICONS;
  readonly types = USER_TYPES;
  readonly tableKey = USER_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(USER_TABLE_KEY);

  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

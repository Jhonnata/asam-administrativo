import { Component, input, output, viewChild } from '@angular/core';
import { SafeHtmlPipe } from '@algures/components';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '@shared/components/grid-table';
import { ROW_ICONS } from '@shared/components/row-icons';
import { RowActionsComponent } from '@shared/components/row-actions/row-actions.component';
import { tag, ui } from '@shared/ui/tw';
import { FORM_LIST_TABLE_KEY } from '../../configs/form-list.configs';
import { FormItem, FormItemPermissions } from '../../models/form-list.models';
import { shortDate } from '@core/utils/format';
import { FORM_STATUS } from '../../configs/form-list.configs';
/** Tabela de Formulários: mostra a lista e avisa o que a pessoa pediu para fazer em cada linha. */
@Component({
  selector: 'app-form-list-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, RowActionsComponent, SafeHtmlPipe],
  templateUrl: './form-list-table.component.html',
})
export class FormItemTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<FormItemPermissions>();

  readonly edit = output<FormItem>();
  readonly remove = output<FormItem>();
  readonly restore = output<FormItem>();
  /** Alteração feita na própria célula, já gravada. */
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly icons = ROW_ICONS;
  readonly tableKey = FORM_LIST_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(FORM_LIST_TABLE_KEY);
  readonly date = (value: string | null, time = false): string => (value ? shortDate(value, time) : '—');
  readonly statusMap = FORM_STATUS;
  readonly send = output<FormItem>();
  readonly answers = output<FormItem>();
  readonly publish = output<FormItem>();
  readonly archive = output<FormItem>();

  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

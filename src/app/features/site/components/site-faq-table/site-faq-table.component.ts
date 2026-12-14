import { Component, input, output, viewChild } from '@angular/core';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '@shared/components/grid-table';
import { RowActionsComponent } from '@shared/components/row-actions/row-actions.component';
import { tag, ui } from '@shared/ui/tw';
import { SITE_FAQ_TABLE_KEY } from '../../configs/site-faq.configs';
import { SiteFaq, SiteFaqPermissions } from '../../models/site-faq.models';
import { shortDate } from '@core/utils/format';
/** Tabela de Perguntas frequentes: mostra a lista e avisa o que a pessoa pediu para fazer em cada linha. */
@Component({
  selector: 'app-site-faq-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, RowActionsComponent],
  templateUrl: './site-faq-table.component.html',
})
export class SiteFaqTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<SiteFaqPermissions>();

  readonly edit = output<SiteFaq>();
  readonly remove = output<SiteFaq>();
  readonly restore = output<SiteFaq>();
  /** Alteração feita na própria célula, já gravada. */
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly tableKey = SITE_FAQ_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(SITE_FAQ_TABLE_KEY);
  readonly date = (value: string | null, time = false): string => (value ? shortDate(value, time) : '—');

  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

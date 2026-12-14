import { Component, input, output, viewChild } from '@angular/core';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '@shared/components/grid-table';
import { RowActionsComponent } from '@shared/components/row-actions/row-actions.component';
import { tag, ui } from '@shared/ui/tw';
import { SITE_PAGE_TABLE_KEY } from '../../configs/site-page.configs';
import { SitePage, SitePagePermissions } from '../../models/site-page.models';
import { shortDate } from '@core/utils/format';
/** Tabela de Páginas do site: mostra a lista e avisa o que a pessoa pediu para fazer em cada linha. */
@Component({
  selector: 'app-site-page-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, RowActionsComponent],
  templateUrl: './site-page-table.component.html',
})
export class SitePageTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<SitePagePermissions>();

  readonly edit = output<SitePage>();
  readonly remove = output<SitePage>();
  readonly restore = output<SitePage>();
  /** Alteração feita na própria célula, já gravada. */
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly tableKey = SITE_PAGE_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(SITE_PAGE_TABLE_KEY);
  readonly date = (value: string | null, time = false): string => (value ? shortDate(value, time) : '—');

  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

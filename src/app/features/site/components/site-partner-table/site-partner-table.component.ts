import { Component, input, output, viewChild } from '@angular/core';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '@shared/components/grid-table';
import { RowActionsComponent } from '@shared/components/row-actions/row-actions.component';
import { tag, ui } from '@shared/ui/tw';
import { SITE_PARTNER_TABLE_KEY } from '../../configs/site-partner.configs';
import { SitePartner, SitePartnerPermissions } from '../../models/site-partner.models';
import { shortDate } from '@core/utils/format';
import { plainText } from '@shared/records/records.utils';
/** Tabela de Parceiros do site: mostra a lista e avisa o que a pessoa pediu para fazer em cada linha. */
@Component({
  selector: 'app-site-partner-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, RowActionsComponent],
  templateUrl: './site-partner-table.component.html',
})
export class SitePartnerTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<SitePartnerPermissions>();

  readonly edit = output<SitePartner>();
  readonly remove = output<SitePartner>();
  readonly restore = output<SitePartner>();
  /** Alteração feita na própria célula, já gravada. */
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly tableKey = SITE_PARTNER_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(SITE_PARTNER_TABLE_KEY);
  readonly date = (value: string | null, time = false): string => (value ? shortDate(value, time) : '—');
  readonly plain = plainText;

  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

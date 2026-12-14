import { Component, input, output, viewChild } from '@angular/core';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '@shared/components/grid-table';
import { RowActionsComponent } from '@shared/components/row-actions/row-actions.component';
import { tag, ui } from '@shared/ui/tw';
import { SITE_SLIDER_TABLE_KEY } from '../../configs/site-slider.configs';
import { SiteSlider, SiteSliderPermissions } from '../../models/site-slider.models';
import { shortDate } from '@core/utils/format';
/** Tabela de Sliders: mostra a lista e avisa o que a pessoa pediu para fazer em cada linha. */
@Component({
  selector: 'app-site-slider-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, RowActionsComponent],
  templateUrl: './site-slider-table.component.html',
})
export class SiteSliderTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<SiteSliderPermissions>();

  readonly edit = output<SiteSlider>();
  readonly remove = output<SiteSlider>();
  readonly restore = output<SiteSlider>();
  /** Alteração feita na própria célula, já gravada. */
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly tableKey = SITE_SLIDER_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(SITE_SLIDER_TABLE_KEY);
  readonly date = (value: string | null, time = false): string => (value ? shortDate(value, time) : '—');

  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

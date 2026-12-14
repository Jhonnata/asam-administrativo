import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { confirmRemove } from '@shared/records/records.utils';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { SiteSliderFormComponent } from '../../components/site-slider-form/site-slider-form.component';
import { SiteSliderTableComponent } from '../../components/site-slider-table/site-slider-table.component';
import { SiteSlider, SiteSliderBody } from '../../models/site-slider.models';
import { SiteSliderStore } from '../../states/site-slider.store';
import { SiteOrderComponent } from '../../components/site-order/site-order.component';
/** Sliders (módulo `site`). */
@Component({
  selector: 'app-site-slider-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ListCardComponent, SiteSliderTableComponent],
  providers: [SiteSliderStore],
  templateUrl: './site-slider-page.component.html',
})
export class SiteSliderPageComponent {
  readonly ui = ui;
  readonly store = inject(SiteSliderStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(SiteSliderTableComponent);

  readonly remote = v2Table('site/sliders', () => this.store.query());

  constructor() {
    effect(() => {
      this.store.status();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: SiteSlider | null): void {
    this.store.resetForm();
    this.aside.open(SiteSliderFormComponent, {
      inputs: { record, state: this.store.form },
      outputs: {
        submitted: (body: SiteSliderBody) => void this.save(record, body),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? 'Editar slide' : 'Novo slide',
      target: 'custom',
      size: EAsideCustomSize.w50,
      id: `site/sliders-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: SiteSlider): Promise<void> {
    const ok = await confirmRemove(this.confirm, { singular: 'slide', feminine: false, name: record.name });
    if (ok) await this.store.removeRecord(record.id);
  }

  private async save(record: SiteSlider | null, body: SiteSliderBody): Promise<void> {
    if (await this.store.save(record, body)) this.aside.close('custom');
  }

  openOrder(): void {
    this.aside.open(SiteOrderComponent, {
      inputs: { resource: 'sliders' },
      outputs: { changed: () => this.table()?.reload() },
      title: 'Ordenar', target: 'custom', size: EAsideCustomSize.w40, id: 'site-sliders-order',
    });
  }
}

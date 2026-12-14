import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { confirmRemove } from '@shared/records/records.utils';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { SiteTestimonialFormComponent } from '../../components/site-testimonial-form/site-testimonial-form.component';
import { SiteTestimonialTableComponent } from '../../components/site-testimonial-table/site-testimonial-table.component';
import { SiteTestimonial, SiteTestimonialBody } from '../../models/site-testimonial.models';
import { SiteTestimonialStore } from '../../states/site-testimonial.store';
import { SiteOrderComponent } from '../../components/site-order/site-order.component';
/** Depoimentos (módulo `site`). */
@Component({
  selector: 'app-site-testimonial-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ListCardComponent, SiteTestimonialTableComponent],
  providers: [SiteTestimonialStore],
  templateUrl: './site-testimonial-page.component.html',
})
export class SiteTestimonialPageComponent {
  readonly ui = ui;
  readonly store = inject(SiteTestimonialStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(SiteTestimonialTableComponent);

  readonly remote = v2Table('site/testimonials', () => this.store.query());

  constructor() {
    effect(() => {
      this.store.status();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: SiteTestimonial | null): void {
    this.store.resetForm();
    this.aside.open(SiteTestimonialFormComponent, {
      inputs: { record, state: this.store.form },
      outputs: {
        submitted: (body: SiteTestimonialBody) => void this.save(record, body),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? 'Editar depoimento' : 'Novo depoimento',
      target: 'custom',
      size: EAsideCustomSize.w50,
      id: `site/testimonials-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: SiteTestimonial): Promise<void> {
    const ok = await confirmRemove(this.confirm, { singular: 'depoimento', feminine: false, name: record.name ?? 'Anônimo' });
    if (ok) await this.store.removeRecord(record.id);
  }

  private async save(record: SiteTestimonial | null, body: SiteTestimonialBody): Promise<void> {
    if (await this.store.save(record, body)) this.aside.close('custom');
  }

  openOrder(): void {
    this.aside.open(SiteOrderComponent, {
      inputs: { resource: 'testimonials' },
      outputs: { changed: () => this.table()?.reload() },
      title: 'Ordenar', target: 'custom', size: EAsideCustomSize.w40, id: 'site-testimonials-order',
    });
  }
}

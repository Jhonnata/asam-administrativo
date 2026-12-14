import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { SelectBox } from '@algures/components';
import { FormsModule } from '@angular/forms';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { confirmRemove } from '@shared/records/records.utils';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { SiteFaqFormComponent } from '../../components/site-faq-form/site-faq-form.component';
import { SiteFaqTableComponent } from '../../components/site-faq-table/site-faq-table.component';
import { SiteFaq, SiteFaqBody } from '../../models/site-faq.models';
import { SiteFaqStore } from '../../states/site-faq.store';
import { SiteOrderComponent } from '../../components/site-order/site-order.component';
import { HOME_OPTIONS } from '../../configs/site-faq.configs';
/** Perguntas frequentes (módulo `site`). */
@Component({
  selector: 'app-site-faq-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ListCardComponent, SiteFaqTableComponent, SelectBox, FormsModule],
  providers: [SiteFaqStore],
  templateUrl: './site-faq-page.component.html',
})
export class SiteFaqPageComponent {
  readonly ui = ui;
  readonly store = inject(SiteFaqStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(SiteFaqTableComponent);

  readonly remote = v2Table('site/faqs', () => this.store.query());
  readonly homeOptions = HOME_OPTIONS;

  constructor() {
    effect(() => {
      this.store.status();
      this.store.filters();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: SiteFaq | null): void {
    this.store.resetForm();
    this.aside.open(SiteFaqFormComponent, {
      inputs: { record, state: this.store.form },
      outputs: {
        submitted: (body: SiteFaqBody) => void this.save(record, body),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? 'Editar pergunta frequente' : 'Nova pergunta frequente',
      target: 'custom',
      size: EAsideCustomSize.w50,
      id: `site/faqs-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: SiteFaq): Promise<void> {
    const ok = await confirmRemove(this.confirm, { singular: 'pergunta frequente', feminine: true, name: record.question });
    if (ok) await this.store.removeRecord(record.id);
  }

  private async save(record: SiteFaq | null, body: SiteFaqBody): Promise<void> {
    if (await this.store.save(record, body)) this.aside.close('custom');
  }

  openOrder(): void {
    this.aside.open(SiteOrderComponent, {
      inputs: { resource: 'faqs' },
      outputs: { changed: () => this.table()?.reload() },
      title: 'Ordenar', target: 'custom', size: EAsideCustomSize.w40, id: 'site-faqs-order',
    });
  }
}

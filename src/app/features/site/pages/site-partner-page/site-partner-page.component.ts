import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { confirmRemove } from '@shared/records/records.utils';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { SitePartnerFormComponent } from '../../components/site-partner-form/site-partner-form.component';
import { SitePartnerTableComponent } from '../../components/site-partner-table/site-partner-table.component';
import { SitePartner, SitePartnerBody } from '../../models/site-partner.models';
import { SitePartnerStore } from '../../states/site-partner.store';

/** Parceiros do site (módulo `site`). */
@Component({
  selector: 'app-site-partner-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ListCardComponent, SitePartnerTableComponent],
  providers: [SitePartnerStore],
  templateUrl: './site-partner-page.component.html',
})
export class SitePartnerPageComponent {
  readonly ui = ui;
  readonly store = inject(SitePartnerStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(SitePartnerTableComponent);

  readonly remote = v2Table('site/partners', () => this.store.query());

  constructor() {
    effect(() => {
      this.store.status();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: SitePartner | null): void {
    this.store.resetForm();
    this.aside.open(SitePartnerFormComponent, {
      inputs: { record, state: this.store.form },
      outputs: {
        submitted: (body: SitePartnerBody) => void this.save(record, body),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? 'Editar parceiro do site' : 'Novo parceiro do site',
      target: 'custom',
      size: EAsideCustomSize.w50,
      id: `site/partners-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: SitePartner): Promise<void> {
    const ok = await confirmRemove(this.confirm, { singular: 'parceiro do site', feminine: false, name: record.name });
    if (ok) await this.store.removeRecord(record.id);
  }

  private async save(record: SitePartner | null, body: SitePartnerBody): Promise<void> {
    if (await this.store.save(record, body)) this.aside.close('custom');
  }
}

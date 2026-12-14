import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { confirmRemove } from '@shared/records/records.utils';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { SiteMenuItemFormComponent } from '../../components/site-menu-item-form/site-menu-item-form.component';
import { SiteMenuItemTableComponent } from '../../components/site-menu-item-table/site-menu-item-table.component';
import { SiteMenuItem, SiteMenuItemBody } from '../../models/site-menu-item.models';
import { SiteMenuItemStore } from '../../states/site-menu-item.store';
import { SiteOrderComponent } from '../../components/site-order/site-order.component';
/** Menu do site (módulo `site`). */
@Component({
  selector: 'app-site-menu-item-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ListCardComponent, SiteMenuItemTableComponent],
  providers: [SiteMenuItemStore],
  templateUrl: './site-menu-item-page.component.html',
})
export class SiteMenuItemPageComponent {
  readonly ui = ui;
  readonly store = inject(SiteMenuItemStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(SiteMenuItemTableComponent);

  readonly remote = v2Table('site/menu', () => this.store.query());

  constructor() {
    effect(() => {
      this.store.status();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  async open(record: SiteMenuItem | null): Promise<void> {
    this.store.resetForm();
    const parents = await this.store.parents();
    this.aside.open(SiteMenuItemFormComponent, {
      inputs: { record, state: this.store.form, parents: parents },
      outputs: {
        submitted: (body: SiteMenuItemBody) => void this.save(record, body),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? 'Editar item do menu' : 'Novo item do menu',
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `site/menu-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: SiteMenuItem): Promise<void> {
    const ok = await confirmRemove(this.confirm, { singular: 'item do menu', feminine: false, name: record.title });
    if (ok) await this.store.removeRecord(record.id);
  }

  private async save(record: SiteMenuItem | null, body: SiteMenuItemBody): Promise<void> {
    if (await this.store.save(record, body)) this.aside.close('custom');
  }

  openOrder(): void {
    this.aside.open(SiteOrderComponent, {
      inputs: { resource: 'menu' },
      outputs: { changed: () => this.table()?.reload() },
      title: 'Ordenar', target: 'custom', size: EAsideCustomSize.w40, id: 'site-menu-order',
    });
  }
}

import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { Router } from '@angular/router';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { confirmRemove } from '@shared/records/records.utils';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { SitePageFormComponent } from '../../components/site-page-form/site-page-form.component';
import { SitePageTableComponent } from '../../components/site-page-table/site-page-table.component';
import { SitePage, SitePageBody } from '../../models/site-page.models';
import { SitePageStore } from '../../states/site-page.store';

/** Páginas do site (módulo `site`). */
@Component({
  selector: 'app-site-page-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ListCardComponent, SitePageTableComponent],
  providers: [SitePageStore],
  templateUrl: './site-page-page.component.html',
})
export class SitePagePageComponent {
  readonly ui = ui;
  readonly store = inject(SitePageStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);
  private readonly table = viewChild(SitePageTableComponent);

  readonly remote = v2Table('site/pages', () => this.store.query(), { title: 'title', slug: 'slug' });

  constructor() {
    effect(() => {
      this.store.status();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: SitePage | null): void {
    this.store.resetForm();
    this.aside.open(SitePageFormComponent, {
      inputs: { record, state: this.store.form },
      outputs: {
        submitted: (body: SitePageBody) => void this.save(record, body),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? 'Editar página' : 'Nova página',
      target: 'custom',
      size: EAsideCustomSize.w60,
      id: `site/pages-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: SitePage): Promise<void> {
    const ok = await confirmRemove(this.confirm, { singular: 'página', feminine: true, name: record.title });
    if (ok) await this.store.removeRecord(record.id);
  }

  private async save(record: SitePage | null, body: SitePageBody): Promise<void> {
    if (await this.store.save(record, body)) this.aside.close('custom');
  }

  openBlocks(): void {
    void this.router.navigateByUrl('/site/blocos');
  }
}

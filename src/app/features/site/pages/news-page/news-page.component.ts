import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { confirmRemove } from '@shared/records/records.utils';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { NewsFormComponent } from '../../components/news-form/news-form.component';
import { NewsTableComponent } from '../../components/news-table/news-table.component';
import { News, NewsBody } from '../../models/news.models';
import { NewsStore } from '../../states/news.store';

/** Notícias (módulo `site`). */
@Component({
  selector: 'app-news-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ListCardComponent, NewsTableComponent],
  providers: [NewsStore],
  templateUrl: './news-page.component.html',
})
export class NewsPageComponent {
  readonly ui = ui;
  readonly store = inject(NewsStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(NewsTableComponent);

  readonly remote = v2Table('news', () => this.store.query(), { title: 'title' });

  constructor() {
    effect(() => {
      this.store.status();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: News | null): void {
    this.store.resetForm();
    this.aside.open(NewsFormComponent, {
      inputs: { record, state: this.store.form },
      outputs: {
        submitted: (body: NewsBody) => void this.save(record, body),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? 'Editar notícia' : 'Nova notícia',
      target: 'custom',
      size: EAsideCustomSize.w60,
      id: `news-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: News): Promise<void> {
    const ok = await confirmRemove(this.confirm, { singular: 'notícia', feminine: true, name: record.title });
    if (ok) await this.store.removeRecord(record.id);
  }

  private async save(record: News | null, body: NewsBody): Promise<void> {
    if (await this.store.save(record, body)) this.aside.close('custom');
  }
}

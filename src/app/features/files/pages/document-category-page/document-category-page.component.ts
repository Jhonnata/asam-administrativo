import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { confirmRemove } from '@shared/records/records.utils';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { DocumentCategoryFormComponent } from '../../components/document-category-form/document-category-form.component';
import { DocumentCategoryTableComponent } from '../../components/document-category-table/document-category-table.component';
import { DocumentCategory, DocumentCategoryBody } from '../../models/document-category.models';
import { DocumentCategoryStore } from '../../states/document-category.store';

/** Categorias de documentos (módulo `documents`). */
@Component({
  selector: 'app-document-category-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ListCardComponent, DocumentCategoryTableComponent],
  providers: [DocumentCategoryStore],
  templateUrl: './document-category-page.component.html',
})
export class DocumentCategoryPageComponent {
  readonly ui = ui;
  readonly store = inject(DocumentCategoryStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(DocumentCategoryTableComponent);

  readonly remote = v2Table('document-categories', () => this.store.query(), { name: 'name' });

  constructor() {
    effect(() => {
      this.store.status();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: DocumentCategory | null): void {
    this.store.resetForm();
    this.aside.open(DocumentCategoryFormComponent, {
      inputs: { record, state: this.store.form },
      outputs: {
        submitted: (body: DocumentCategoryBody) => void this.save(record, body),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? 'Editar categoria de documento' : 'Nova categoria de documento',
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `document-categories-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: DocumentCategory): Promise<void> {
    const ok = await confirmRemove(this.confirm, { singular: 'categoria de documento', feminine: true, name: record.name });
    if (ok) await this.store.removeRecord(record.id);
  }

  private async save(record: DocumentCategory | null, body: DocumentCategoryBody): Promise<void> {
    if (await this.store.save(record, body)) this.aside.close('custom');
  }
}

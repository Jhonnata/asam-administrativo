import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { confirmRemove } from '@shared/records/records.utils';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { ClassificationFormComponent } from '../../components/classification-form/classification-form.component';
import { ClassificationTableComponent } from '../../components/classification-table/classification-table.component';
import { Classification, ClassificationBody } from '../../models/classification.models';
import { ClassificationStore } from '../../states/classification.store';

/** Classificações (módulo `courses`). */
@Component({
  selector: 'app-classification-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ListCardComponent, ClassificationTableComponent],
  providers: [ClassificationStore],
  templateUrl: './classification-page.component.html',
})
export class ClassificationPageComponent {
  readonly ui = ui;
  readonly store = inject(ClassificationStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(ClassificationTableComponent);

  readonly remote = v2Table('classifications', () => this.store.query(), { name: 'name', abbreviation: 'abbreviation', created_at: 'created_at' });

  constructor() {
    effect(() => {
      this.store.status();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: Classification | null): void {
    this.store.resetForm();
    this.aside.open(ClassificationFormComponent, {
      inputs: { record, state: this.store.form },
      outputs: {
        submitted: (body: ClassificationBody) => void this.save(record, body),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? 'Editar classificação' : 'Nova classificação',
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `classifications-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: Classification): Promise<void> {
    const ok = await confirmRemove(this.confirm, { singular: 'classificação', feminine: true, name: record.name, note: 'Classificação em uso no desempenho de alguma disciplina não pode ser excluída.' });
    if (ok) await this.store.removeRecord(record.id);
  }

  private async save(record: Classification | null, body: ClassificationBody): Promise<void> {
    if (await this.store.save(record, body)) this.aside.close('custom');
  }
}

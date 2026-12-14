import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { SelectBox } from '@algures/components';
import { FormsModule } from '@angular/forms';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { confirmRemove } from '@shared/records/records.utils';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { OccurrenceFormComponent } from '../../components/occurrence-form/occurrence-form.component';
import { OccurrenceTableComponent } from '../../components/occurrence-table/occurrence-table.component';
import { Occurrence, OccurrenceBody } from '../../models/occurrence.models';
import { OccurrenceStore } from '../../states/occurrence.store';

/** Ocorrências (módulo `apprentices`). */
@Component({
  selector: 'app-occurrence-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ListCardComponent, OccurrenceTableComponent, SelectBox, FormsModule],
  providers: [OccurrenceStore],
  templateUrl: './occurrence-page.component.html',
})
export class OccurrencePageComponent {
  readonly ui = ui;
  readonly store = inject(OccurrenceStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(OccurrenceTableComponent);

  readonly remote = v2Table('occurrences', () => this.store.query(), { created_at: 'created_at' });
  readonly deletedOptions = [{ id: 'all', text: 'Todos' }, { id: 1, text: 'Somente excluídas' }];

  constructor() {
    effect(() => {
      this.store.status();
      this.store.filters();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: Occurrence | null): void {
    this.store.resetForm();
    this.aside.open(OccurrenceFormComponent, {
      inputs: { record, state: this.store.form },
      outputs: {
        submitted: (body: OccurrenceBody) => void this.save(record, body),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? 'Editar ocorrência' : 'Nova ocorrência',
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `occurrences-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: Occurrence): Promise<void> {
    const ok = await confirmRemove(this.confirm, { singular: 'ocorrência', feminine: true, permanent: true, name: record.apprentice_name ?? '' });
    if (ok) await this.store.removeRecord(record.id);
  }

  private async save(record: Occurrence | null, body: OccurrenceBody): Promise<void> {
    if (await this.store.save(record, body)) this.aside.close('custom');
  }
}

import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { confirmRemove } from '@shared/records/records.utils';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { ActivityFormComponent } from '../../components/activity-form/activity-form.component';
import { ActivityTableComponent } from '../../components/activity-table/activity-table.component';
import { Activity, ActivityBody } from '../../models/activity.models';
import { ActivityStore } from '../../states/activity.store';

/** Atividades socioeducativas (módulo `courses`). */
@Component({
  selector: 'app-activity-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ListCardComponent, ActivityTableComponent],
  providers: [ActivityStore],
  templateUrl: './activity-page.component.html',
})
export class ActivityPageComponent {
  readonly ui = ui;
  readonly store = inject(ActivityStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(ActivityTableComponent);

  readonly remote = v2Table('subjects', () => this.store.query(), { name: 'name', created_at: 'created_at' });

  constructor() {
    effect(() => {
      this.store.status();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: Activity | null): void {
    this.store.resetForm();
    this.aside.open(ActivityFormComponent, {
      inputs: { record, state: this.store.form },
      outputs: {
        submitted: (body: ActivityBody) => void this.save(record, body),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? 'Editar atividade socioeducativa' : 'Nova atividade socioeducativa',
      target: 'custom',
      size: EAsideCustomSize.w50,
      id: `subjects-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: Activity): Promise<void> {
    const ok = await confirmRemove(this.confirm, { singular: 'atividade socioeducativa', feminine: true, name: record.name, note: 'Atividade ligada a algum curso não pode ser excluída: retire-a dos cursos antes.' });
    if (ok) await this.store.removeRecord(record.id);
  }

  private async save(record: Activity | null, body: ActivityBody): Promise<void> {
    if (await this.store.save(record, body)) this.aside.close('custom');
  }
}

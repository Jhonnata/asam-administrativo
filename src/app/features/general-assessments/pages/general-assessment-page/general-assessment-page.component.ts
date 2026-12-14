import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { confirmRemove } from '@shared/records/records.utils';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { GeneralAssessmentFormComponent } from '../../components/general-assessment-form/general-assessment-form.component';
import { GeneralAssessmentTableComponent } from '../../components/general-assessment-table/general-assessment-table.component';
import { GeneralAssessment, GeneralAssessmentBody } from '../../models/general-assessment.models';
import { GeneralAssessmentStore } from '../../states/general-assessment.store';

/** Avaliações gerais (módulo `assessments`). */
@Component({
  selector: 'app-general-assessment-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ListCardComponent, GeneralAssessmentTableComponent],
  providers: [GeneralAssessmentStore],
  templateUrl: './general-assessment-page.component.html',
})
export class GeneralAssessmentPageComponent {
  readonly ui = ui;
  readonly store = inject(GeneralAssessmentStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(GeneralAssessmentTableComponent);

  readonly remote = v2Table('assessments', () => this.store.query(), { name: 'name', created_at: 'created_at' });

  constructor() {
    effect(() => {
      this.store.status();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: GeneralAssessment | null): void {
    this.store.resetForm();
    this.aside.open(GeneralAssessmentFormComponent, {
      inputs: { record, state: this.store.form },
      outputs: {
        submitted: (body: GeneralAssessmentBody) => void this.save(record, body),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? 'Editar avaliação' : 'Nova avaliação',
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `assessments-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: GeneralAssessment): Promise<void> {
    const ok = await confirmRemove(this.confirm, { singular: 'avaliação', feminine: true, name: record.name });
    if (ok) await this.store.removeRecord(record.id);
  }

  private async save(record: GeneralAssessment | null, body: GeneralAssessmentBody): Promise<void> {
    if (await this.store.save(record, body)) this.aside.close('custom');
  }
}

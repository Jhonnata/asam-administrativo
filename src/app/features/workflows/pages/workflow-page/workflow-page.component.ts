import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { SelectBox } from '@algures/components';
import { FormsModule } from '@angular/forms';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { confirmRemove } from '@shared/records/records.utils';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { WorkflowFormComponent } from '../../components/workflow-form/workflow-form.component';
import { WorkflowTableComponent } from '../../components/workflow-table/workflow-table.component';
import { Workflow, WorkflowBody } from '../../models/workflow.models';
import { WorkflowStore } from '../../states/workflow.store';
import { WORKFLOW_STATUS_OPTIONS } from '../../configs/workflow.configs';
/** Fluxos de trabalho (módulo `workflows`). */
@Component({
  selector: 'app-workflow-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ListCardComponent, WorkflowTableComponent, SelectBox, FormsModule],
  providers: [WorkflowStore],
  templateUrl: './workflow-page.component.html',
})
export class WorkflowPageComponent {
  readonly ui = ui;
  readonly store = inject(WorkflowStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(WorkflowTableComponent);

  readonly remote = v2Table('workflows', () => this.store.query(), { name: 'name' });
  readonly statusOptions = [{ id: 'all', text: 'Todos' }, ...WORKFLOW_STATUS_OPTIONS];

  constructor() {
    effect(() => {
      this.store.status();
      this.store.filters();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: Workflow | null): void {
    this.store.resetForm();
    this.aside.open(WorkflowFormComponent, {
      inputs: { record, state: this.store.form },
      outputs: {
        submitted: (body: WorkflowBody) => void this.save(record, body),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? 'Editar fluxo de trabalho' : 'Novo fluxo de trabalho',
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `workflows-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: Workflow): Promise<void> {
    const ok = await confirmRemove(this.confirm, { singular: 'fluxo de trabalho', feminine: false, name: record.name });
    if (ok) await this.store.removeRecord(record.id);
  }

  private async save(record: Workflow | null, body: WorkflowBody): Promise<void> {
    if (await this.store.save(record, body)) this.aside.close('custom');
  }

  async run(record: Workflow): Promise<void> {
    const ok = await this.confirm.ask({ title: 'Executar fluxo', message: `Executar "${record.name}" agora para os aprendizes acompanhados?`, confirmLabel: 'Executar' });
    if (ok) await this.store.execute(record.id);
  }
}

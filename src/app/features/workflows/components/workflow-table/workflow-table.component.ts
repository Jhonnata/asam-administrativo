import { Component, input, output, viewChild } from '@angular/core';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '@shared/components/grid-table';
import { RowActionsComponent } from '@shared/components/row-actions/row-actions.component';
import { tag, ui } from '@shared/ui/tw';
import { WORKFLOW_TABLE_KEY } from '../../configs/workflow.configs';
import { Workflow, WorkflowPermissions } from '../../models/workflow.models';
import { shortDate } from '@core/utils/format';
import { WORKFLOW_STATUS } from '../../configs/workflow.configs';
/** Tabela de Fluxos de trabalho: mostra a lista e avisa o que a pessoa pediu para fazer em cada linha. */
@Component({
  selector: 'app-workflow-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, RowActionsComponent],
  templateUrl: './workflow-table.component.html',
})
export class WorkflowTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<WorkflowPermissions>();

  readonly edit = output<Workflow>();
  readonly remove = output<Workflow>();
  readonly restore = output<Workflow>();
  /** Alteração feita na própria célula, já gravada. */
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly tableKey = WORKFLOW_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(WORKFLOW_TABLE_KEY);
  readonly date = (value: string | null, time = false): string => (value ? shortDate(value, time) : '—');
  readonly statusMap = WORKFLOW_STATUS;
  readonly run = output<Workflow>();

  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

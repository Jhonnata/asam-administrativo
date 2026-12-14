import { Component, input, output, viewChild } from '@angular/core';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '@shared/components/grid-table';
import { RowActionsComponent } from '@shared/components/row-actions/row-actions.component';
import { tag, ui } from '@shared/ui/tw';
import { GENERAL_ASSESSMENT_TABLE_KEY } from '../../configs/general-assessment.configs';
import { GeneralAssessment, GeneralAssessmentPermissions } from '../../models/general-assessment.models';
import { shortDate } from '@core/utils/format';
/** Tabela de Avaliações gerais: mostra a lista e avisa o que a pessoa pediu para fazer em cada linha. */
@Component({
  selector: 'app-general-assessment-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, RowActionsComponent],
  templateUrl: './general-assessment-table.component.html',
})
export class GeneralAssessmentTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<GeneralAssessmentPermissions>();

  readonly edit = output<GeneralAssessment>();
  readonly remove = output<GeneralAssessment>();
  readonly restore = output<GeneralAssessment>();
  /** Alteração feita na própria célula, já gravada. */
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly tableKey = GENERAL_ASSESSMENT_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(GENERAL_ASSESSMENT_TABLE_KEY);
  readonly date = (value: string | null, time = false): string => (value ? shortDate(value, time) : '—');

  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

import { Component, input, output, viewChild } from '@angular/core';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '@shared/components/grid-table';
import { RowActionsComponent } from '@shared/components/row-actions/row-actions.component';
import { tag, ui } from '@shared/ui/tw';
import { QUIZ_TABLE_KEY } from '../../configs/quiz.configs';
import { QuizItem, QuizItemPermissions } from '../../models/quiz.models';
import { shortDate } from '@core/utils/format';
/** Tabela de Quizzes: mostra a lista e avisa o que a pessoa pediu para fazer em cada linha. */
@Component({
  selector: 'app-quiz-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, RowActionsComponent],
  templateUrl: './quiz-table.component.html',
})
export class QuizItemTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<QuizItemPermissions>();

  readonly edit = output<QuizItem>();
  readonly remove = output<QuizItem>();
  readonly restore = output<QuizItem>();
  /** Alteração feita na própria célula, já gravada. */
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly tableKey = QUIZ_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(QUIZ_TABLE_KEY);
  readonly date = (value: string | null, time = false): string => (value ? shortDate(value, time) : '—');
  readonly questions = output<QuizItem>();
  readonly results = output<QuizItem>();

  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

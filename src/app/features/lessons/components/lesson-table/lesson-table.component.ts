import { Component, input, output, viewChild } from '@angular/core';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '@shared/components/grid-table';
import { RowActionsComponent } from '@shared/components/row-actions/row-actions.component';
import { tag, ui } from '@shared/ui/tw';
import { LESSON_TABLE_KEY } from '../../configs/lesson.configs';
import { Lesson, LessonPermissions } from '../../models/lesson.models';
import { shortDate } from '@core/utils/format';
import { plainText } from '@shared/records/records.utils';
/** Tabela de Temas: mostra a lista e avisa o que a pessoa pediu para fazer em cada linha. */
@Component({
  selector: 'app-lesson-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, RowActionsComponent],
  templateUrl: './lesson-table.component.html',
})
export class LessonTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<LessonPermissions>();

  readonly edit = output<Lesson>();
  readonly remove = output<Lesson>();
  readonly restore = output<Lesson>();
  /** Alteração feita na própria célula, já gravada. */
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly tableKey = LESSON_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(LESSON_TABLE_KEY);
  readonly date = (value: string | null, time = false): string => (value ? shortDate(value, time) : '—');
  readonly plain = plainText;

  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

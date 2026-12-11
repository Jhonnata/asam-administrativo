import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GridRemoteConfig, GridTableComponent, IGridRow, NGridColumn } from '../../../../shared/components/grid-table';
import { gridComments, gridPreferencesUrl } from '../../../../core/grid-comments';
import { CLASS_COLUMNS, CLASS_TABLE_SETTINGS } from '../../../../core/remote-table';
import { ui } from '../../../../shared/ui/tw';

/** Turmas do instrutor, nas colunas do legado (`classesTeacher.classes.js`): Turma (com o dia), Identificador, Curso e "Ver Turma". */
@Component({
  selector: 'app-class-table',
  standalone: true,
  // linha de 48px e "Abrir" no toque valem para o grid-table dentro deste componente
  host: { '[class]': 'ui.gridMedia' },
  imports: [GridTableComponent, NGridColumn, RouterLink],
  templateUrl: './class-table.component.html',
})
export class ClassTableComponent {
  readonly gridPreferencesUrl = gridPreferencesUrl;
  readonly ui = ui;
  readonly tableKey = input.required<string>({ alias: 'table-key' });
  readonly remote = input.required<GridRemoteConfig<IGridRow>>();
  readonly noDataText = input('Nenhuma turma encontrada.', { alias: 'no-data-text' });
  readonly exporting = input<'xlsx' | 'pdf' | null>(null);
  readonly export = output<'xlsx' | 'pdf'>();

  readonly columns = CLASS_COLUMNS;
  readonly comments = gridComments('admin-classes');
  readonly settings = CLASS_TABLE_SETTINGS;
}

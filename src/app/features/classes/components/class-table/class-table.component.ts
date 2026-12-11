import { Component, input } from '@angular/core';
import { GridRemoteConfig, GridTableComponent, IGridRow, NGridColumn } from '../../../../shared/components/grid-table';
import { gridComments, gridPreferencesUrl } from '../../../../core/grid-comments';
import { CLASS_COLUMNS, CLASS_TABLE_SETTINGS, classStatus } from '../../../../core/remote-table';
import { tag, ui } from '../../../../shared/ui/tw';

/** Tabela de turmas compartilhada: turma com o curso embaixo e a situação em tag (tema padrão e compacta). */
@Component({
  selector: 'app-class-table',
  standalone: true,
  // linha de 48px e "Abrir" no toque valem para o grid-table dentro deste componente
  host: { '[class]': 'ui.gridMedia' },
  imports: [GridTableComponent, NGridColumn],
  templateUrl: './class-table.component.html',
})
export class ClassTableComponent {
  readonly gridPreferencesUrl = gridPreferencesUrl;
  readonly ui = ui;
  readonly tag = tag;
  readonly tableKey = input.required<string>({ alias: 'table-key' });
  readonly remote = input.required<GridRemoteConfig<IGridRow>>();
  readonly noDataText = input('Nenhuma turma encontrada.', { alias: 'no-data-text' });

  readonly columns = CLASS_COLUMNS;
  readonly comments = gridComments('admin-classes');
  readonly settings = CLASS_TABLE_SETTINGS;
  readonly status = classStatus;
}

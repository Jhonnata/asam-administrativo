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
  template: `
    <grid-table [table-key]="tableKey()" [preferences-endpoint]="gridPreferencesUrl(tableKey())" theme="default" header-style="board" density="compact" comments-append-to="body" [row-details]="comments" [settings-overrides]="settings"
                [row-accent]="true" [remote]="remote()" [columns]="columns" [per-page]="15" [show-per-page]="true" [per-page-options]="[15, 30, 60]"
                [show-footer]="true" copyright="Copyright © 2026 ASAM" [emit-row-clicked]="false" [no-data-text]="noDataText()">
      <nifty-grid-column column="class"><ng-template let-row>
        <div [class]="ui.cellStack + ' px-2'">
          <strong [title]="row.name || row.identifier">{{ row.name || row.identifier || '—' }}</strong>
          <small [title]="row.courseName">{{ row.courseName || 'Curso não informado' }}</small>
        </div>
      </ng-template></nifty-grid-column>
      <nifty-grid-column column="status"><ng-template let-row>
        @let s = status(row.status);
        <span [class]="ui.cellPad"><span [class]="tag(s.tone)">{{ s.label }}</span></span>
      </ng-template></nifty-grid-column>
    </grid-table>
  `,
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

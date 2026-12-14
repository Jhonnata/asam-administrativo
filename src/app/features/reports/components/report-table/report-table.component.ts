import { Component, input, output, viewChild } from '@angular/core';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '@shared/components/grid-table';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { tag, ui } from '@shared/ui/tw';
import { REPORT_TABLE_KEY } from '../../configs/reports.configs';
import { Report } from '../../models/reports.models';

/** Cadastro dos relatórios: editar, ver o SQL, executar e remover. */
@Component({
  selector: 'app-report-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn],
  templateUrl: './report-table.component.html',
})
export class ReportTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<{ update: boolean; delete: boolean; export: boolean }>();

  readonly edit = output<Report>();
  readonly sql = output<Report>();
  readonly execute = output<Report>();
  readonly remove = output<Report>();
  readonly restore = output<Report>();
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly tableKey = REPORT_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(REPORT_TABLE_KEY);
  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

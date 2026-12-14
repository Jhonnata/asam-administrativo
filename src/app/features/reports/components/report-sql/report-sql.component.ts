import { Component, input, Signal } from '@angular/core';
import { ui } from '@shared/ui/tw';
import { ReportsState } from '../../models/reports.models';

/** A consulta que a exportação rodaria, com os valores à parte. */
@Component({
  selector: 'app-report-sql',
  standalone: true,
  templateUrl: './report-sql.component.html',
})
export class ReportSqlComponent {
  readonly state = input.required<Signal<ReportsState['sql']>>();
  readonly ui = ui;
}

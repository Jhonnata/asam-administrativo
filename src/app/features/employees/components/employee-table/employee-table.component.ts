import { Component, input, output, viewChild } from '@angular/core';
import { SafeHtmlPipe } from '@algures/components';
import { initials } from '../../../../core/format';
import { gridPreferencesUrl } from '../../../../core/grid-comments';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '../../../../shared/components/grid-table';
import { ROW_ICONS } from '../../../../shared/components/row-icons';
import { tag, ui } from '../../../../shared/ui/tw';
import { EMPLOYEE_TABLE_KEY } from '../../configs/employees.configs';
import { Employee, EmployeePermissions } from '../../models/employee.models';

/** Tabela de funcionários: mostra a lista e avisa o que a pessoa pediu para fazer em cada linha. */
@Component({
  selector: 'app-employee-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, SafeHtmlPipe],
  templateUrl: './employee-table.component.html',
})
export class EmployeeTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<EmployeePermissions>();
  readonly editable = input(false);
  readonly printing = input<number | null>(null);

  readonly edit = output<Employee>();
  readonly remove = output<Employee>();
  readonly restore = output<Employee>();
  readonly badge = output<Employee>();
  /** Alteração feita na própria célula, já gravada. */
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly icons = ROW_ICONS;
  readonly initials = initials;
  readonly tableKey = EMPLOYEE_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(EMPLOYEE_TABLE_KEY);

  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

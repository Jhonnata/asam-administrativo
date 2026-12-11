import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, EAsideCustomSize, SafeHtmlPipe, SelectBox } from '@algures/components';
import { v2Table } from '../../../../core/v2-table';
import { ROW_ICONS } from '../../../../shared/components/row-icons';
import { StatusFilterComponent } from '../../../../shared/components/status-filter/status-filter.component';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { ui } from '../../../../shared/ui/tw';
import { EmployeeFormComponent } from '../../components/employee-form/employee-form.component';
import { EmployeeTableComponent } from '../../components/employee-table/employee-table.component';
import { EMPLOYEE_SORT_FIELDS } from '../../configs/employees.configs';
import { Employee, EmployeeFormValue } from '../../models/employee.models';
import { EmployeesStore } from '../../states/employees.store';

/**
 * Funcionários (módulo `employees`): lista com filtros por departamento e profissão, cadastro e foto. Como o legado:
 * departamento e função trocados na própria célula, situação na chave liga/desliga, Excel/PDF de todos os registros
 * e crachá (frente e verso) por funcionário.
 */
@Component({
  selector: 'app-employees-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [FormsModule, EmployeeTableComponent, StatusFilterComponent, SelectBox, SafeHtmlPipe],
  providers: [EmployeesStore],
  templateUrl: './employees-page.component.html',
})
export class EmployeesPageComponent {
  readonly ui = ui;
  readonly icons = ROW_ICONS;
  readonly store = inject(EmployeesStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(EmployeeTableComponent);

  readonly remote = v2Table('employees', () => this.store.params(), EMPLOYEE_SORT_FIELDS);

  constructor() {
    void this.store.loadOptions();
    effect(() => {
      this.store.status();
      this.store.department();
      this.store.designation();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: Employee | null): void {
    this.store.openForm(record);
    this.aside.open(EmployeeFormComponent, {
      inputs: { record, departments: this.store.departments(), designations: this.store.designations(), state: this.store.form },
      outputs: {
        submitted: (value: EmployeeFormValue) => void this.save(record, value),
        photoCropped: (file: File) => { if (record) void this.store.uploadPhoto(record, file); },
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? `Editar funcionário · ${record.name}` : 'Novo funcionário',
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `employee-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: Employee): Promise<void> {
    const ok = await this.confirm.ask({ title: 'Excluir funcionário', message: `Excluir ${record.name}? Ele poderá ser restaurado depois.`, confirmLabel: 'Excluir', danger: true });
    if (ok) await this.store.remove(record);
  }

  private async save(record: Employee | null, value: EmployeeFormValue): Promise<void> {
    if (await this.store.save(record, value)) this.aside.close('custom');
  }
}

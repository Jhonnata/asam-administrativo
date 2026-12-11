import { IGridColumn } from '../../../shared/components/grid-table';
import { EmployeeFormState, Option } from '../models/employee.models';

export const EMPLOYEE_TABLE_KEY = 'admin-employees-v1';

export const EMPLOYEE_SORT_FIELDS: Record<string, string> = { employee: 'name' };

export const EMPTY_EMPLOYEE_FORM: EmployeeFormState = { saving: false, uploading: false, photo: null, error: null, errors: {} };

/** Como o legado: departamento e função trocados na própria célula e situação na chave liga/desliga. */
export function employeeColumns(editable: boolean, departments: Option[], designations: Option[]): IGridColumn[] {
  const select = (list: Option[]) => ({ type: 'select', editable: true, list, options: { inline: true, valueField: 'id', labelField: 'name' } });
  return [
    { columnDef: 'employee', field: 'name', text: 'Funcionário', type: 'text', sort: true, minWidth: 300 },
    editable
      ? { columnDef: 'department_id', field: 'department_id', text: 'Departamento', minWidth: 180, ...select(departments) }
      : { columnDef: 'department', field: 'department_name', text: 'Departamento', type: 'text', minWidth: 180 },
    editable
      ? { columnDef: 'designation_id', field: 'designation_id', text: 'Profissão', minWidth: 180, ...select(designations) }
      : { columnDef: 'designation', field: 'designation_name', text: 'Profissão', type: 'text', minWidth: 180 },
    editable
      ? { columnDef: 'activated', field: 'activated', text: 'Ativo', type: 'switcher', editable: true, width: '70  px', align: 'center' }
      : { columnDef: 'state', field: 'activated', text: 'Situação', type: 'text', width: '120px', align: 'center' },
    { columnDef: 'actions', field: 'id', text: 'Ações', type: 'text', width: '140px', resizable: false },
  ] as IGridColumn[];
}

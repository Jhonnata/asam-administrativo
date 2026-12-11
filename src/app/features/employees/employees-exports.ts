import { downloadXlsx, printPdf } from '../../shared/utils/table-export';
import { Employee, ExportFormat } from './models/employee.models';

/** Excel ou PDF da lista de funcionários. */
export function exportEmployees(format: ExportFormat, employees: Employee[]): void {
  const table = {
    name: 'funcionarios', title: 'Funcionários',
    headers: ['Funcionário', 'Matrícula', 'Departamento', 'Profissão', 'Situação'],
    rows: employees.map(employee => [
      employee.name, employee.employee_number, employee.department_name, employee.designation_name,
      employee.deleted_at ? 'Excluído' : employee.activated ? 'Ativo' : 'Inativo',
    ]),
  };
  if (format === 'xlsx') downloadXlsx(table); else printPdf(table);
}

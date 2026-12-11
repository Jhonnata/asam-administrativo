import { Route } from '@angular/router';
import { PageData } from '../../shared/layouts/admin/layout.types';
import { permissionGuard } from '../auth/guards/auth.guard';

/** Funcionários. */
export const EMPLOYEE_ROUTES: Route[] = [
  {
    path: 'funcionarios',
    canActivate: [permissionGuard],
    data: { title: 'Funcionários', subtitle: 'Equipe, departamentos, profissões e fotos', module: 'employees' } satisfies PageData,
    loadComponent: () => import('./pages/employees-page/employees-page.component').then(m => m.EmployeesPageComponent),
  },
];

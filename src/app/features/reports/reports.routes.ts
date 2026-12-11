import { Route } from '@angular/router';
import { PageData } from '../../shared/layouts/admin/layout.types';
import { permissionGuard } from '../auth/guards/auth.guard';
import { crudRoute } from '../crud/crud.routes';
import { REPORTS } from '../crud/configs/reports.configs';

/** Relatórios. */
export const REPORT_ROUTES: Route[] = [
  crudRoute('relatorios', REPORTS, 'Relatórios com filtros e exportação para planilha'),
  {
    path: 'relatorios/:id',
    canActivate: [permissionGuard],
    data: { title: 'Relatório', subtitle: 'Escolha as colunas e os filtros e baixe a planilha', module: 'reports' } satisfies PageData,
    loadComponent: () => import('./pages/report-runner/report-runner.component').then(m => m.ReportRunnerComponent),
  },
];

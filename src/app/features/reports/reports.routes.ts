import { Route } from '@angular/router';
import { permissionGuard } from '@core/guards/auth.guard';
import { PageData } from '@layout/layout.types';

/** Relatórios: cartões e cadastro, e a execução de cada um. */
export const REPORT_ROUTES: Route[] = [
  {
    path: 'relatorios',
    canActivate: [permissionGuard],
    data: { title: 'Relatórios', subtitle: 'Relatórios com filtros e exportação para planilha', module: 'reports' } satisfies PageData,
    loadComponent: () => import('./pages/reports-page/reports-page.component').then(m => m.ReportsPageComponent),
  },
  {
    path: 'relatorios/:id',
    canActivate: [permissionGuard],
    data: { title: 'Relatório', subtitle: 'Escolha as colunas e os filtros e baixe a planilha', module: 'reports' } satisfies PageData,
    loadComponent: () => import('./pages/report-runner/report-runner.component').then(m => m.ReportRunnerComponent),
  },
];

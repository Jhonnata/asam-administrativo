import { Route } from '@angular/router';
import { PageData } from '../../shared/layouts/admin/layout.types';
import { permissionGuard } from '../auth/guards/auth.guard';

/** Visão geral e indicadores de ensino. */
export const DASHBOARD_ROUTES: Route[] = [
  {
    path: 'dashboard',
    data: { title: 'Visão geral', subtitle: 'Indicadores, gráficos e pontos de atenção do seu perfil' } satisfies PageData,
    loadComponent: () => import('./pages/dashboard-page/dashboard-page.component').then(m => m.DashboardPageComponent),
  },
  {
    path: 'indicadores',
    canActivate: [permissionGuard],
    data: { title: 'Indicadores de ensino', subtitle: 'Contratos, encerramentos, perfil dos contratados e ausências, ano a ano', module: 'reports' } satisfies PageData,
    loadComponent: () => import('./pages/teaching-indicators-page/teaching-indicators-page.component').then(m => m.TeachingIndicatorsPageComponent),
  },
];

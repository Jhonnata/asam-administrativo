import { Route } from '@angular/router';
import { permissionGuard } from '@core/guards/auth.guard';
import { PageData } from '@layout/layout.types';

export const WORKFLOW_ROUTES: Route[] = [
  {
    path: 'fluxos-de-trabalho',
    canActivate: [permissionGuard],
    data: { title: 'Fluxos de trabalho', subtitle: 'Fluxos que acompanham e evoluem os aprendizes das turmas', module: 'workflows' } satisfies PageData,
    loadComponent: () => import('./pages/workflow-page/workflow-page.component').then(m => m.WorkflowPageComponent),
  },
];

import { Route } from '@angular/router';
import { permissionGuard } from '@core/guards/auth.guard';
import { PageData } from '@layout/layout.types';

export const CLASSIFICATION_ROUTES: Route[] = [
  {
    path: 'academico/classificacoes',
    canActivate: [permissionGuard],
    data: { title: 'Classificações', subtitle: 'Classificações de desempenho das disciplinas', module: 'courses' } satisfies PageData,
    loadComponent: () => import('./pages/classification-page/classification-page.component').then(m => m.ClassificationPageComponent),
  },
];

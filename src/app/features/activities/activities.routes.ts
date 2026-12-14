import { Route } from '@angular/router';
import { permissionGuard } from '@core/guards/auth.guard';
import { PageData } from '@layout/layout.types';

export const ACTIVITY_ROUTES: Route[] = [
  {
    path: 'academico/atividades',
    canActivate: [permissionGuard],
    data: { title: 'Atividades socioeducativas', subtitle: 'Atividades socioeducativas dos cursos', module: 'courses' } satisfies PageData,
    loadComponent: () => import('./pages/activity-page/activity-page.component').then(m => m.ActivityPageComponent),
  },
];

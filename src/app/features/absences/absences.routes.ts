import { Route } from '@angular/router';
import { permissionGuard } from '@core/guards/auth.guard';
import { PageData } from '@layout/layout.types';

/** Controle de Faltas. */
export const ABSENCE_ROUTES: Route[] = [
  {
    path: 'faltas',
    canActivate: [permissionGuard],
    data: { title: 'Controle de Faltas', subtitle: 'Faltas dos aprendizes em todas as turmas', module: 'classes' } satisfies PageData,
    loadComponent: () => import('./pages/absences-page/absences-page.component').then(m => m.AbsencesPageComponent),
  },
];

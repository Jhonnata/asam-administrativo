import { Route } from '@angular/router';
import { permissionGuard } from '@core/guards/auth.guard';
import { PageData } from '@layout/layout.types';

export const OCCURRENCE_ROUTES: Route[] = [
  {
    path: 'ocorrencias',
    canActivate: [permissionGuard],
    data: { title: 'Ocorrências', subtitle: 'Ocorrências registradas sobre os aprendizes', module: 'apprentices' } satisfies PageData,
    loadComponent: () => import('./pages/occurrence-page/occurrence-page.component').then(m => m.OccurrencePageComponent),
  },
];

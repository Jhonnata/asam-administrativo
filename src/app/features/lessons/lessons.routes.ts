import { Route } from '@angular/router';
import { permissionGuard } from '@core/guards/auth.guard';
import { PageData } from '@layout/layout.types';

export const LESSON_ROUTES: Route[] = [
  {
    path: 'academico/temas',
    canActivate: [permissionGuard],
    data: { title: 'Temas', subtitle: 'Temas das aulas', module: 'courses' } satisfies PageData,
    loadComponent: () => import('./pages/lesson-page/lesson-page.component').then(m => m.LessonPageComponent),
  },
];

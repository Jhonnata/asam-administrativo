import { Route } from '@angular/router';
import { permissionGuard } from '@core/guards/auth.guard';
import { PageData } from '@layout/layout.types';

export const GENERAL_ASSESSMENT_ROUTES: Route[] = [
  {
    path: 'academico/avaliacoes-gerais',
    canActivate: [permissionGuard],
    data: { title: 'Avaliações gerais', subtitle: 'Provas e avaliações gerais', module: 'assessments' } satisfies PageData,
    loadComponent: () => import('./pages/general-assessment-page/general-assessment-page.component').then(m => m.GeneralAssessmentPageComponent),
  },
];

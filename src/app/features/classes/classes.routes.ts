import { Route } from '@angular/router';
import { PageData } from '@layout/layout.types';
import { permissionGuard } from '@core/guards/auth.guard';

/** Telas do módulo de turmas: lista, overview da turma, boletim e desempenho do aprendiz, e as turmas do instrutor. */
export const CLASS_ROUTES: Route[] = [
  { path: 'turmas/todas', redirectTo: '/turmas', pathMatch: 'full' },
  {
    path: 'turmas',
    data: { title: 'Turmas', subtitle: 'Iniciação, Formação Continuada, Aprendizagem Profissional e aprendizes próximos de evoluir' } satisfies PageData,
    loadComponent: () => import('./pages/classes-page/classes-page.component').then(m => m.ClassesPageComponent),
  },
  {
    path: 'turmas/:id',
    canActivate: [permissionGuard],
    data: { title: 'Turma', subtitle: 'Matriculados, listas de presença, avaliações e carômetro', module: 'classes' } satisfies PageData,
    loadComponent: () => import('./pages/class-overview-page/class-overview-page.component').then(m => m.ClassOverviewPageComponent),
  },
  {
    path: 'turmas/:id/aprendizes/:apprentice/boletim',
    data: { title: 'Boletim', subtitle: 'Notas, presença e encontros do aprendiz na turma' } satisfies PageData,
    loadComponent: () => import('./pages/subscriber-report-card-page/subscriber-report-card-page.component').then(m => m.SubscriberReportCardPageComponent),
  },
  {
    path: 'turmas/:id/aprendizes/:apprentice/desempenho',
    data: { title: 'Desempenho', subtitle: 'Visão geral do desempenho do aprendiz na turma' } satisfies PageData,
    loadComponent: () => import('./pages/subscriber-performance-page/subscriber-performance-page.component').then(m => m.SubscriberPerformancePageComponent),
  },
  {
    path: 'minhas-turmas',
    data: { title: 'Minhas turmas', subtitle: 'Turmas do instrutor por modalidade' } satisfies PageData,
    loadComponent: () => import('./pages/teacher-classes-page/teacher-classes-page.component').then(m => m.TeacherClassesPageComponent),
  },
];

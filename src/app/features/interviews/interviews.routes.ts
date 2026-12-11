import { Route } from '@angular/router';
import { PageData } from '../../shared/layouts/admin/layout.types';
import { permissionGuard } from '../auth/guards/auth.guard';

const calendar = () => import('./pages/interview-calendar/interview-calendar.component').then(m => m.InterviewCalendarComponent);

/** Agenda geral e agenda da triagem (por processo seletivo): a mesma tela. */
export const INTERVIEW_ROUTES: Route[] = [
  {
    path: 'entrevistas',
    canActivate: [permissionGuard],
    data: { title: 'Agenda de entrevistas', subtitle: 'Entrevistas e agendamentos em calendário', module: 'interviews' } satisfies PageData,
    loadComponent: calendar,
  },
  ...['processos-seletivos/agenda', 'processos-seletivos/:id/agenda'].map(path => ({
    path,
    canActivate: [permissionGuard],
    data: { title: 'Agenda da triagem', subtitle: 'Entrevistas de um processo seletivo, filtradas por etapa', module: 'interviews', scope: 'process' } satisfies PageData & { scope: string },
    loadComponent: calendar,
  })),
];

import { Route } from '@angular/router';
import { PageData } from '../../shared/layouts/admin/layout.types';
import { permissionGuard } from '../auth/guards/auth.guard';
import { crudRoute } from '../crud/crud.routes';
import { SELECTION_PROCESSES, SELECTION_REGIONS } from '../crud/configs/selection.configs';

/** Processos seletivos. A agenda (`processos-seletivos/agenda`) é do módulo de entrevistas e vem antes no app.routes. */
export const SELECTION_ROUTES: Route[] = [
  {
    path: 'processos-seletivos',
    data: { title: 'Processos de triagem', subtitle: 'Processos disponíveis para acompanhamento' } satisfies PageData,
    loadComponent: () => import('./pages/selection-processes-page/selection-processes-page.component').then(m => m.SelectionProcessesPageComponent),
  },
  crudRoute('processos-seletivos/lista', SELECTION_PROCESSES, 'Todos os processos seletivos'),
  crudRoute('processos-seletivos/localizacoes', SELECTION_REGIONS, 'Bairros e faixas de CEP aceitos nas inscrições'),
  {
    path: 'processos-seletivos/:id',
    canActivate: [permissionGuard],
    data: { title: 'Processo seletivo', subtitle: 'Situação, vagas e etapas', module: 'selection-processes' } satisfies PageData,
    loadComponent: () => import('./pages/process-overview-page/process-overview-page.component').then(m => m.ProcessOverviewPageComponent),
  },
  {
    path: 'processos-seletivos/:id/inscricoes',
    canActivate: [permissionGuard],
    data: { title: 'Gerenciar candidatos', subtitle: 'Inscritos do processo seletivo', module: 'selection-processes' } satisfies PageData,
    loadComponent: () => import('./pages/process-enrollments-page/process-enrollments-page.component').then(m => m.ProcessEnrollmentsPageComponent),
  },
];

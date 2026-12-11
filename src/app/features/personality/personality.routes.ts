import { Route, Router } from '@angular/router';
import { inject } from '@angular/core';
import { PageData } from '../../shared/layouts/admin/layout.types';
import { permissionGuard } from '../auth/guards/auth.guard';
import { PERSONALITY_TESTS } from '../crud/configs/evaluations.configs';

/** Testes de personalidade. */
export const PERSONALITY_ROUTES: Route[] = [
  {
    path: 'academico/testes-de-personalidade',
    canActivate: [permissionGuard],
    data: { title: 'Teste de Personalidade', subtitle: 'Testes DISC, Big Five e MBTI, o banco de questões e as mensagens de cada faixa de pontuação', module: PERSONALITY_TESTS.module } satisfies PageData,
    loadComponent: () => import('./pages/personality-page/personality-page.component').then(m => m.PersonalityPageComponent),
  },
  // endereços antigos das abas
  { path: 'academico/questoes-de-personalidade', redirectTo: () => inject(Router).createUrlTree(['/academico/testes-de-personalidade'], { queryParams: { aba: 'questoes' } }) },
  { path: 'academico/tracos-de-personalidade', redirectTo: () => inject(Router).createUrlTree(['/academico/testes-de-personalidade'], { queryParams: { aba: 'mensagens' } }) },
];

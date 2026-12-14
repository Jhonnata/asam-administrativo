import { Route } from '@angular/router';
import { permissionGuard } from '@core/guards/auth.guard';
import { PageData } from '@layout/layout.types';

/** O que se faz dentro de um jogo, de um quiz e de um canvas. */
export const GAME_ROUTES: Route[] = [
  {
    path: 'academico/jogos/:id',
    canActivate: [permissionGuard],
    data: { title: 'Jogo', subtitle: 'Trilhas, portos e ranking', module: 'assessments' } satisfies PageData,
    loadComponent: () => import('./pages/game-page/game-page.component').then(m => m.GamePageComponent),
  },
  {
    path: 'academico/quizzes/:id/resultados',
    canActivate: [permissionGuard],
    data: { title: 'Resultados do quiz', subtitle: 'Participantes, ranking e correção', module: 'assessments' } satisfies PageData,
    loadComponent: () => import('./pages/quiz-results-page/quiz-results-page.component').then(m => m.QuizResultsPageComponent),
  },
  {
    path: 'academico/canvas/:id/trabalhos',
    canActivate: [permissionGuard],
    data: { title: 'Trabalhos do canvas', subtitle: 'Notas, liberação e ranking', module: 'assessments' } satisfies PageData,
    loadComponent: () => import('./pages/canvas-works-page/canvas-works-page.component').then(m => m.CanvasWorksPageComponent),
  },
  {
    path: 'academico/jogos',
    canActivate: [permissionGuard],
    data: { title: 'Jogos', subtitle: 'Jogos educativos', module: 'assessments' } satisfies PageData,
    loadComponent: () => import('./pages/game-list-page/game-list-page.component').then(m => m.GameItemPageComponent),
  },
  {
    path: 'academico/quizzes',
    canActivate: [permissionGuard],
    data: { title: 'Quizzes', subtitle: 'Quizzes das turmas e dos jogos', module: 'assessments' } satisfies PageData,
    loadComponent: () => import('./pages/quiz-page/quiz-page.component').then(m => m.QuizItemPageComponent),
  },
  {
    path: 'academico/canvas',
    canActivate: [permissionGuard],
    data: { title: 'Canvas', subtitle: 'Atividades de canvas', module: 'assessments' } satisfies PageData,
    loadComponent: () => import('./pages/canvas-page/canvas-page.component').then(m => m.CanvasItemPageComponent),
  },
];

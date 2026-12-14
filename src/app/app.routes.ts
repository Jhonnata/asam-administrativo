import { Routes } from '@angular/router';
import { AUTH_ROUTES } from '@features/auth/auth.routes';
import { authGuard } from '@core/guards/auth.guard';
import { AdminLayoutComponent } from '@layout/components/admin-layout/admin-layout.component';
import { APP_MODULES } from './app.registry';
import { moduleRoutes, retryUnknownRoute } from '@core/routing/module-routes';

export const routes: Routes = [
  ...AUTH_ROUTES,
  {
    path: '',
    component: AdminLayoutComponent,
    canActivateChild: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'modulo-indisponivel',
        loadComponent: () => import('@layout/modulo-indisponivel/modulo-indisponivel.component').then(m => m.ModuloIndisponivelComponent),
      },
      ...moduleRoutes(APP_MODULES),
      {
        path: '**',
        canMatch: [retryUnknownRoute],
        loadComponent: () => import('@layout/modulo-indisponivel/modulo-indisponivel.component').then(m => m.ModuloIndisponivelComponent),
      },
    ],
  },
];

import { Route } from '@angular/router';
import { guestGuard } from './guards/auth.guard';

/** Login (fora do layout do administrativo). */
export const AUTH_ROUTES: Route[] = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login-page/login-page.component').then(m => m.LoginPageComponent),
  },
];

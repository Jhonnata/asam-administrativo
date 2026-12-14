import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from '../services/auth.store';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthStore);
  return auth.isAuthenticated() ? true : inject(Router).parseUrl('/login');
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthStore);
  return auth.isAuthenticated() ? inject(Router).parseUrl('/dashboard') : true;
};

export const homeRedirectGuard: CanActivateFn = () => {
  const router = inject(Router);
  return router.parseUrl(inject(AuthStore).isAuthenticated() ? '/dashboard' : '/login');
};

/**
 * Tela que exige um módulo (route data `module`/`action`): espera as permissões do usuário e,
 * sem acesso, volta ao painel. É só conforto de navegação; quem barra é a API.
 */
export const permissionGuard: CanActivateFn = async route => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  const module = route.data['module'] as string | undefined;
  if (!module) return true;
  await auth.loadAccess();
  return auth.can()(module, (route.data['action'] as string | undefined) ?? 'view') ? true : router.parseUrl('/dashboard?denied=1');
};

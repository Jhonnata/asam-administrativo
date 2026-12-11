import { Route } from '@angular/router';
import { PageData } from '../../shared/layouts/admin/layout.types';
import { permissionGuard } from '../auth/guards/auth.guard';

/** Usuários do sistema. */
export const USER_ROUTES: Route[] = [
  {
    path: 'usuarios',
    canActivate: [permissionGuard],
    data: { title: 'Usuários', subtitle: 'Contas de acesso, perfis e situação', module: 'users' } satisfies PageData,
    loadComponent: () => import('./pages/users-page/users-page.component').then(m => m.UsersPageComponent),
  },
];

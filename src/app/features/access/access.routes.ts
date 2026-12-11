import { Route } from '@angular/router';
import { PageData } from '../../shared/layouts/admin/layout.types';
import { permissionGuard } from '../auth/guards/auth.guard';
import { LookupConfig } from '../settings/models/lookup.models';

/** Permissões, módulos, perfis e itens do menu. */
export const ACCESS_ROUTES: Route[] = [
  {
    path: 'permissoes',
    canActivate: [permissionGuard],
    data: { title: 'Permissões de usuários', subtitle: 'O que cada usuário pode ver e fazer em cada módulo', module: 'access-control' } satisfies PageData,
    loadComponent: () => import('./pages/permissions-page/permissions-page.component').then(m => m.PermissionsPageComponent),
  },
  {
    path: 'modulos',
    canActivate: [permissionGuard],
    data: { title: 'Módulos e ações', subtitle: 'Catálogo usado nas permissões e no menu', module: 'access-control' } satisfies PageData,
    loadComponent: () => import('./pages/modules-page/modules-page.component').then(m => m.ModulesPageComponent),
  },
  {
    path: 'perfis',
    canActivate: [permissionGuard],
    data: {
      title: 'Perfis', subtitle: 'Perfis do sistema antigo (ADM, COO, PTN...): o código decide o que cada um vê lá', module: 'access-control',
      lookup: { resource: 'access-profiles', singular: 'perfil', plural: 'Perfis', profile: true, module: 'access-control' } satisfies LookupConfig,
    } satisfies PageData & { lookup: LookupConfig },
    loadComponent: () => import('../settings/pages/lookup-page/lookup-page.component').then(m => m.LookupPageComponent),
  },
  {
    path: 'menu',
    canActivate: [permissionGuard],
    data: { title: 'Itens do menu', subtitle: 'Grupos, links e o módulo que libera cada item', module: 'access-control' } satisfies PageData,
    loadComponent: () => import('./pages/menu-page/menu-page.component').then(m => m.MenuPageComponent),
  },
];

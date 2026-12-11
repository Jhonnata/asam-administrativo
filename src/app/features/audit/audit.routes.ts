import { Route } from '@angular/router';
import { PageData } from '../../shared/layouts/admin/layout.types';
import { permissionGuard } from '../auth/guards/auth.guard';

/** Auditoria. */
export const AUDIT_ROUTES: Route[] = [
  {
    path: 'auditoria',
    canActivate: [permissionGuard],
    data: { title: 'Auditoria', subtitle: 'Histórico de alterações, com o antes e o depois de cada campo', module: 'audit' } satisfies PageData,
    loadComponent: () => import('./pages/audit-page/audit-page.component').then(m => m.AuditPageComponent),
  },
];

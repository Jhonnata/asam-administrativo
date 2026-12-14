import { Route } from '@angular/router';
import { permissionGuard } from '@core/guards/auth.guard';
import { PageData } from '@layout/layout.types';

export const FORM_ROUTES: Route[] = [
  {
    path: 'formularios',
    canActivate: [permissionGuard],
    data: { title: 'Formulários', subtitle: 'Formulários e documentos enviados aos aprendizes', module: 'documents' } satisfies PageData,
    loadComponent: () => import('./pages/form-list-page/form-list-page.component').then(m => m.FormItemPageComponent),
  },
];

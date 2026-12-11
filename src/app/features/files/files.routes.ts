import { Route } from '@angular/router';
import { PageData } from '../../shared/layouts/admin/layout.types';
import { permissionGuard } from '../auth/guards/auth.guard';
import { crudRoute } from '../crud/crud.routes';
import { DOCUMENT_CATEGORIES } from '../crud/configs/crud.configs';

/** Gerenciador de arquivos e categorias de documentos. */
export const FILE_ROUTES: Route[] = [
  {
    path: 'arquivos',
    canActivate: [permissionGuard],
    data: { title: 'Gerenciar arquivos', subtitle: 'Arquivos do site: imagens, PDFs e documentos', module: 'files' } satisfies PageData,
    loadComponent: () => import('./pages/file-manager-page/file-manager-page.component').then(m => m.FileManagerPageComponent),
  },
  crudRoute('arquivos/categorias', DOCUMENT_CATEGORIES, 'Categorias dos documentos e quem pode vê-los'),
];

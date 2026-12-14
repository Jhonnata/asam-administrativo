import { Route } from '@angular/router';
import { permissionGuard } from '@core/guards/auth.guard';
import { PageData } from '@core/models/page.models';
import { CrudConfig, DetailConfig } from '@shared/crud/models/crud.models';

/** Rota de um cadastro genérico: a tela lê o `CrudConfig` do `data` da rota. */
export function crudRoute(path: string, config: CrudConfig, subtitle: string): Route {
  return {
    path,
    canActivate: [permissionGuard],
    data: { title: config.plural, subtitle, module: config.module, crud: config } satisfies PageData & { crud: CrudConfig },
    loadComponent: () => import('@shared/crud/pages/crud-page/crud-page.component').then(m => m.CrudPageComponent),
  };
}

/** Rota de detalhe: cabeçalho do registro e abas (cadastros filhos). */
export function detailRoute(path: string, config: DetailConfig, title: string): Route {
  return {
    path,
    canActivate: [permissionGuard],
    data: { title, subtitle: 'Dados e vínculos do registro', module: config.module, detail: config } satisfies PageData & { detail: DetailConfig },
    loadComponent: () => import('@shared/crud/pages/detail-page/detail-page.component').then(m => m.DetailPageComponent),
  };
}
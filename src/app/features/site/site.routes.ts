import { Route } from '@angular/router';
import { permissionGuard } from '@core/guards/auth.guard';
import { PageData } from '@layout/layout.types';

export const SITE_ROUTES: Route[] = [
  {
    path: 'site/blocos',
    canActivate: [permissionGuard],
    data: { title: 'Blocos de ícones', subtitle: 'Blocos usados nas páginas do site', module: 'site' } satisfies PageData,
    loadComponent: () => import('./pages/icon-blocks-page/icon-blocks-page.component').then(m => m.IconBlocksPageComponent),
  },
  {
    path: 'site/sliders',
    canActivate: [permissionGuard],
    data: { title: 'Sliders', subtitle: 'Slides da página inicial', module: 'site' } satisfies PageData,
    loadComponent: () => import('./pages/site-slider-page/site-slider-page.component').then(m => m.SiteSliderPageComponent),
  },
  {
    path: 'site/menu',
    canActivate: [permissionGuard],
    data: { title: 'Menu do site', subtitle: 'Itens do menu do site', module: 'site' } satisfies PageData,
    loadComponent: () => import('./pages/site-menu-item-page/site-menu-item-page.component').then(m => m.SiteMenuItemPageComponent),
  },
  {
    path: 'site/faq',
    canActivate: [permissionGuard],
    data: { title: 'Perguntas frequentes', subtitle: 'Perguntas frequentes do site', module: 'site' } satisfies PageData,
    loadComponent: () => import('./pages/site-faq-page/site-faq-page.component').then(m => m.SiteFaqPageComponent),
  },
  {
    path: 'site/depoimentos',
    canActivate: [permissionGuard],
    data: { title: 'Depoimentos', subtitle: 'Depoimentos exibidos no site', module: 'site' } satisfies PageData,
    loadComponent: () => import('./pages/site-testimonial-page/site-testimonial-page.component').then(m => m.SiteTestimonialPageComponent),
  },
  {
    path: 'site/parceiros',
    canActivate: [permissionGuard],
    data: { title: 'Parceiros do site', subtitle: 'Parceiros exibidos no site', module: 'site' } satisfies PageData,
    loadComponent: () => import('./pages/site-partner-page/site-partner-page.component').then(m => m.SitePartnerPageComponent),
  },
  {
    path: 'site/paginas',
    canActivate: [permissionGuard],
    data: { title: 'Páginas do site', subtitle: 'Páginas institucionais do site', module: 'site' } satisfies PageData,
    loadComponent: () => import('./pages/site-page-page/site-page-page.component').then(m => m.SitePagePageComponent),
  },
  {
    path: 'site/noticias',
    canActivate: [permissionGuard],
    data: { title: 'Notícias', subtitle: 'Notícias publicadas no site', module: 'site' } satisfies PageData,
    loadComponent: () => import('./pages/news-page/news-page.component').then(m => m.NewsPageComponent),
  },
];

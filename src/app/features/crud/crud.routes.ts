import { Route } from '@angular/router';
import { permissionGuard } from '../auth/guards/auth.guard';
import { PageData } from '../../shared/layouts/admin/layout.types';
import { ASSESSMENTS, CLASSIFICATIONS, LESSONS, SCHOOLS, SUBJECTS } from './configs/crud.configs';
import { CANVAS, GAMES, QUIZ_DETAIL, QUIZZES } from './configs/evaluations.configs';
import { FORMS, OCCURRENCES, WORKFLOWS } from './configs/documents.configs';
import { ABSENCES } from './configs/classes.configs';
import { SCHOOL_DETAIL } from './configs/partners.configs';
import { SITE_FAQS, SITE_MENU, SITE_NEWS, SITE_PAGES, SITE_PARTNERS, SITE_SLIDERS, SITE_TESTIMONIALS } from './configs/site.configs';
import { CrudConfig, DetailConfig } from './models/crud.models';

/** Rota de um cadastro genérico: a tela lê o `CrudConfig` do `data` da rota. */
export function crudRoute(path: string, config: CrudConfig, subtitle: string): Route {
  return {
    path,
    canActivate: [permissionGuard],
    data: { title: config.plural, subtitle, module: config.module, crud: config } satisfies PageData & { crud: CrudConfig },
    loadComponent: () => import('./pages/crud-page/crud-page.component').then(m => m.CrudPageComponent),
  };
}

/** Rota de detalhe: cabeçalho do registro e abas (cadastros filhos). */
export function detailRoute(path: string, config: DetailConfig, title: string): Route {
  return {
    path,
    canActivate: [permissionGuard],
    data: { title, subtitle: 'Dados e vínculos do registro', module: config.module, detail: config } satisfies PageData & { detail: DetailConfig },
    loadComponent: () => import('./pages/detail-page/detail-page.component').then(m => m.DetailPageComponent),
  };
}

/** Telas genéricas que ainda não têm um módulo próprio. */
export const CRUD_ROUTES: Route[] = [
  crudRoute('academico/classificacoes', CLASSIFICATIONS, 'Classificações das atividades socioeducativas'),
  crudRoute('academico/atividades', SUBJECTS, 'Atividades socioeducativas que compõem os cursos'),
  crudRoute('academico/temas', LESSONS, 'Temas das aulas'),
  crudRoute('academico/jogos', GAMES, 'Jogos educativos'),
  crudRoute('academico/quizzes', QUIZZES, 'Quizzes das turmas e dos jogos'),
  detailRoute('academico/quizzes/:id', QUIZ_DETAIL, 'Quiz'),
  crudRoute('academico/canvas', CANVAS, 'Atividades de canvas'),
  crudRoute('academico/avaliacoes-gerais', ASSESSMENTS, 'Avaliações gerais do módulo acadêmico'),
  crudRoute('escolas', SCHOOLS, 'Escolas dos aprendizes'),
  detailRoute('escolas/:id', SCHOOL_DETAIL, 'Escola'),
  crudRoute('faltas', ABSENCES, 'Faltas dos aprendizes em todas as turmas'),
  crudRoute('fluxos-de-trabalho', WORKFLOWS, 'Fluxos que acompanham e evoluem os aprendizes das turmas'),
  crudRoute('ocorrencias', OCCURRENCES, 'Ocorrências registradas sobre os aprendizes'),
  crudRoute('formularios', FORMS, 'Formulários e documentos enviados aos aprendizes'),
  crudRoute('site/sliders', SITE_SLIDERS, 'Slides da página inicial'),
  crudRoute('site/menu', SITE_MENU, 'Itens do menu do site'),
  crudRoute('site/faq', SITE_FAQS, 'Perguntas frequentes do site'),
  crudRoute('site/depoimentos', SITE_TESTIMONIALS, 'Depoimentos exibidos no site'),
  crudRoute('site/parceiros', SITE_PARTNERS, 'Parceiros exibidos no site'),
  crudRoute('site/paginas', SITE_PAGES, 'Páginas institucionais do site'),
  crudRoute('site/noticias', SITE_NEWS, 'Notícias publicadas no site'),
];

import { inject } from '@angular/core';
import { Route, Router } from '@angular/router';
import { permissionGuard } from '../auth/states/auth.guard';
import { PageData } from '../../shared/layouts/admin/layout.types';
import {
  ASSESSMENTS, CERTIFICATES, CLASS_GROUPS, CLASSIFICATIONS, COURSES, DOCUMENT_CATEGORIES, LESSONS, SCHOOLS, SUBJECTS,
} from './crud.configs';
import {
  CANVAS, GAMES, KNOWLEDGE_TEST_DETAIL, KNOWLEDGE_TESTS, PERSONALITY_TESTS,
  QUESTION_DETAIL, QUESTIONS, QUIZ_DETAIL, QUIZZES,
} from './evaluations.configs';
import { SELECTION_PROCESS_DETAIL, SELECTION_PROCESSES, SELECTION_REGIONS } from './selection.configs';
import { FORMS, OCCURRENCES, WORKFLOWS } from './documents.configs';
import { ABSENCES, CLASS_DETAIL } from './classes.configs';
import { REPORTS } from './reports.configs';
import { SITE_FAQS, SITE_MENU, SITE_NEWS, SITE_PAGES, SITE_PARTNERS, SITE_SLIDERS, SITE_TESTIMONIALS } from './site.configs';
import { CrudConfig, DetailConfig } from './crud.models';
import { ADMISSION_PROCESS_DETAIL, ADMISSION_PROCESSES, CONTRACT_DETAIL, CONTRACTS, PARTNER_DETAIL, PARTNERS, SCHOOL_DETAIL } from './partners.configs';

/** Rota de um cadastro genérico: a tela lê o `CrudConfig` do `data` da rota. */
export function crudRoute(path: string, config: CrudConfig, subtitle: string): Route {
  return {
    path,
    canActivate: [permissionGuard],
    data: { title: config.plural, subtitle, module: config.module, crud: config } satisfies PageData & { crud: CrudConfig },
    loadComponent: () => import('./crud-page.component').then(m => m.CrudPageComponent),
  };
}

/** Rota de detalhe: cabeçalho do registro e abas (cadastros filhos). */
export function detailRoute(path: string, config: DetailConfig, title: string): Route {
  return {
    path,
    canActivate: [permissionGuard],
    data: { title, subtitle: 'Dados e vínculos do registro', module: config.module, detail: config } satisfies PageData & { detail: DetailConfig },
    loadComponent: () => import('./detail-page.component').then(m => m.DetailPageComponent),
  };
}

export const CRUD_ROUTES: Route[] = [
  crudRoute('academico/classificacoes', CLASSIFICATIONS, 'Classificações das atividades socioeducativas'),
  crudRoute('academico/atividades', SUBJECTS, 'Atividades socioeducativas que compõem os cursos'),
  crudRoute('academico/cursos', COURSES, 'Cursos, carga horária e certificado'),
  crudRoute('academico/grupos-de-turmas', CLASS_GROUPS, 'Grupos que reúnem as turmas de um curso'),
  crudRoute('academico/temas', LESSONS, 'Temas das aulas'),
  crudRoute('academico/certificados', CERTIFICATES, 'Modelos de certificado dos cursos'),
  crudRoute('academico/questoes', QUESTIONS, 'Banco de questões das avaliações'),
  detailRoute('academico/questoes/:id', QUESTION_DETAIL, 'Questão'),
  crudRoute('academico/avaliacoes', KNOWLEDGE_TESTS, 'Testes de conhecimento aplicados nas turmas e nos processos seletivos'),
  detailRoute('academico/avaliacoes/:id', KNOWLEDGE_TEST_DETAIL, 'Avaliação'),
  {
    path: 'academico/testes-de-personalidade',
    canActivate: [permissionGuard],
    data: { title: 'Teste de Personalidade', subtitle: 'Testes DISC, Big Five e MBTI, o banco de questões e as mensagens de cada faixa de pontuação', module: PERSONALITY_TESTS.module } satisfies PageData,
    loadComponent: () => import('../personality/personality-page.component').then(m => m.PersonalityPageComponent),
  },
  // endereços antigos das abas
  { path: 'academico/questoes-de-personalidade', redirectTo: () => inject(Router).createUrlTree(['/academico/testes-de-personalidade'], { queryParams: { aba: 'questoes' } }) },
  { path: 'academico/tracos-de-personalidade', redirectTo: () => inject(Router).createUrlTree(['/academico/testes-de-personalidade'], { queryParams: { aba: 'mensagens' } }) },
  crudRoute('academico/jogos', GAMES, 'Jogos educativos'),
  crudRoute('academico/quizzes', QUIZZES, 'Quizzes das turmas e dos jogos'),
  detailRoute('academico/quizzes/:id', QUIZ_DETAIL, 'Quiz'),
  crudRoute('academico/canvas', CANVAS, 'Atividades de canvas'),
  crudRoute('academico/avaliacoes-gerais', ASSESSMENTS, 'Avaliações gerais do módulo acadêmico'),
  crudRoute('escolas', SCHOOLS, 'Escolas dos aprendizes'),
  detailRoute('escolas/:id', SCHOOL_DETAIL, 'Escola'),
  crudRoute('empresas', PARTNERS, 'Empresas parceiras e seus contatos, cobranças e ocorrências'),
  detailRoute('empresas/:id', PARTNER_DETAIL, 'Empresa'),
  {
    ...crudRoute('contratos', CONTRACTS, 'Contratos de aprendizagem entre aprendizes e empresas'),
    loadComponent: () => import('../contracts/contracts-page.component').then(m => m.ContractsPageComponent),
  },
  detailRoute('contratos/:id', CONTRACT_DETAIL, 'Contrato'),
  crudRoute('processos-de-admissao', ADMISSION_PROCESSES, 'Modelos de etapas da admissão'),
  detailRoute('processos-de-admissao/:id', ADMISSION_PROCESS_DETAIL, 'Processo de admissão'),
  crudRoute('arquivos/categorias', DOCUMENT_CATEGORIES, 'Categorias dos documentos e quem pode vê-los'),
  ...['processos-seletivos/agenda', 'processos-seletivos/:id/agenda'].map(path => ({
    path,
    canActivate: [permissionGuard],
    data: { title: 'Agenda da triagem', subtitle: 'Entrevistas de um processo seletivo, filtradas por etapa', module: 'interviews', scope: 'process' } satisfies PageData & { scope: string },
    loadComponent: () => import('./interview-calendar.component').then(m => m.InterviewCalendarComponent),
  })),
  crudRoute('processos-seletivos/lista', SELECTION_PROCESSES, 'Todos os processos seletivos'),
  crudRoute('processos-seletivos/localizacoes', SELECTION_REGIONS, 'Bairros e faixas de CEP aceitos nas inscrições'),
  detailRoute('processos-seletivos/:id', SELECTION_PROCESS_DETAIL, 'Processo seletivo'),
  {
    path: 'entrevistas',
    canActivate: [permissionGuard],
    data: { title: 'Agenda de entrevistas', subtitle: 'Entrevistas e agendamentos em calendário', module: 'interviews' } satisfies PageData,
    loadComponent: () => import('./interview-calendar.component').then(m => m.InterviewCalendarComponent),
  },
  detailRoute('turmas/:id', CLASS_DETAIL, 'Turma'),
  crudRoute('faltas', ABSENCES, 'Faltas dos aprendizes em todas as turmas'),
  crudRoute('fluxos-de-trabalho', WORKFLOWS, 'Fluxos que acompanham e evoluem os aprendizes das turmas'),
  crudRoute('ocorrencias', OCCURRENCES, 'Ocorrências registradas sobre os aprendizes'),
  crudRoute('formularios', FORMS, 'Formulários e documentos enviados aos aprendizes'),
  crudRoute('relatorios', REPORTS, 'Relatórios com filtros e exportação para planilha'),
  {
    path: 'relatorios/:id',
    canActivate: [permissionGuard],
    data: { title: 'Relatório', subtitle: 'Escolha as colunas e os filtros e baixe a planilha', module: 'reports' } satisfies PageData,
    loadComponent: () => import('./report-runner.component').then(m => m.ReportRunnerComponent),
  },
  {
    path: 'auditoria',
    canActivate: [permissionGuard],
    data: { title: 'Auditoria', subtitle: 'Histórico de alterações, com o antes e o depois de cada campo', module: 'audit' } satisfies PageData,
    loadComponent: () => import('../audit/audit-page.component').then(m => m.AuditPageComponent),
  },
  crudRoute('site/sliders', SITE_SLIDERS, 'Slides da página inicial'),
  crudRoute('site/menu', SITE_MENU, 'Itens do menu do site'),
  crudRoute('site/faq', SITE_FAQS, 'Perguntas frequentes do site'),
  crudRoute('site/depoimentos', SITE_TESTIMONIALS, 'Depoimentos exibidos no site'),
  crudRoute('site/parceiros', SITE_PARTNERS, 'Parceiros exibidos no site'),
  crudRoute('site/paginas', SITE_PAGES, 'Páginas institucionais do site'),
  crudRoute('site/noticias', SITE_NEWS, 'Notícias publicadas no site'),
];

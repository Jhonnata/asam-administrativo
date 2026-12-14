import { Route } from '@angular/router';
import { crudRoute, detailRoute } from '@shared/crud/routes';
import { SCHOOLS } from './configs/crud.configs';
import { QUIZ_DETAIL } from './configs/evaluations.configs';
import { SCHOOL_DETAIL } from './configs/partners.configs';

/** Telas genéricas que ainda não têm um módulo próprio. */
export const CRUD_ROUTES: Route[] = [
  detailRoute('academico/quizzes/:id', QUIZ_DETAIL, 'Quiz'),
  crudRoute('escolas', SCHOOLS, 'Escolas dos aprendizes'),
  detailRoute('escolas/:id', SCHOOL_DETAIL, 'Escola'),
];

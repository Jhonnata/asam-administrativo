import { Route } from '@angular/router';
import { crudRoute, detailRoute } from '../crud/crud.routes';
import { QUESTION_DETAIL, QUESTIONS } from '../crud/configs/evaluations.configs';

/** Banco de questões. */
export const QUESTION_ROUTES: Route[] = [
  crudRoute('academico/questoes', QUESTIONS, 'Banco de questões das avaliações'),
  detailRoute('academico/questoes/:id', QUESTION_DETAIL, 'Questão'),
];

import { Route } from '@angular/router';
import { crudRoute, detailRoute } from '@shared/crud/routes';
import { KNOWLEDGE_TEST_DETAIL, KNOWLEDGE_TESTS } from '../crud/configs/evaluations.configs';

/** Testes de conhecimento. */
export const KNOWLEDGE_TEST_ROUTES: Route[] = [
  crudRoute('academico/avaliacoes', KNOWLEDGE_TESTS, 'Testes de conhecimento aplicados nas turmas e nos processos seletivos'),
  detailRoute('academico/avaliacoes/:id', KNOWLEDGE_TEST_DETAIL, 'Avaliação'),
];

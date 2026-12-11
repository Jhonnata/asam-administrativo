import { Route } from '@angular/router';
import { crudRoute, detailRoute } from '../crud/crud.routes';
import { ADMISSION_PROCESS_DETAIL, ADMISSION_PROCESSES } from '../crud/configs/partners.configs';

/** Processos de admissão e suas etapas. */
export const ADMISSION_ROUTES: Route[] = [
  crudRoute('processos-de-admissao', ADMISSION_PROCESSES, 'Modelos de etapas da admissão'),
  detailRoute('processos-de-admissao/:id', ADMISSION_PROCESS_DETAIL, 'Processo de admissão'),
];

import { Route } from '@angular/router';
import { crudRoute } from '@shared/crud/routes';
import { CLASS_GROUPS } from '../crud/configs/crud.configs';

/** Grupos de turmas. */
export const CLASS_GROUP_ROUTES: Route[] = [
  crudRoute('academico/grupos-de-turmas', CLASS_GROUPS, 'Grupos que reúnem as turmas de um curso'),
];

import { Route } from '@angular/router';
import { crudRoute } from '../crud/crud.routes';
import { CERTIFICATES, COURSES } from '../crud/configs/crud.configs';

/** Cursos e modelos de certificado. */
export const COURSE_ROUTES: Route[] = [
  crudRoute('academico/cursos', COURSES, 'Cursos, carga horária e certificado'),
  crudRoute('academico/certificados', CERTIFICATES, 'Modelos de certificado dos cursos'),
];

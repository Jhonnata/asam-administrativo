import { Route } from '@angular/router';
import { crudRoute, detailRoute } from '../crud/crud.routes';
import { PARTNER_DETAIL, PARTNERS } from '../crud/configs/partners.configs';

/** Empresas parceiras. */
export const PARTNER_ROUTES: Route[] = [
  crudRoute('empresas', PARTNERS, 'Empresas parceiras e seus contatos, cobranças e ocorrências'),
  detailRoute('empresas/:id', PARTNER_DETAIL, 'Empresa'),
];

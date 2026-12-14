import { Route } from '@angular/router';
import { crudRoute, detailRoute } from '@shared/crud/routes';
import { CONTRACT_DETAIL, CONTRACTS } from '../crud/configs/partners.configs';

/** Contratos de aprendizagem. */
export const CONTRACT_ROUTES: Route[] = [
  {
    ...crudRoute('contratos', CONTRACTS, 'Contratos de aprendizagem entre aprendizes e empresas'),
    loadComponent: () => import('./pages/contracts-page/contracts-page.component').then(m => m.ContractsPageComponent),
  },
  detailRoute('contratos/:id', CONTRACT_DETAIL, 'Contrato'),
];

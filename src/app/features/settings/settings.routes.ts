import { Route } from '@angular/router';
import { PageData } from '@layout/layout.types';
import { permissionGuard } from '@core/guards/auth.guard';
import { LookupConfig } from '@shared/lookups/models/lookup.models';

const lookup = (path: string, resource: string, singular: string, plural: string, subtitle: string, modality = false): Route => ({
  path: `cadastros/${path}`,
  canActivate: [permissionGuard],
  data: { title: plural, subtitle, module: 'settings', lookup: { resource, singular, plural, modality } satisfies LookupConfig } satisfies PageData & { lookup: LookupConfig },
  loadComponent: () => import('@shared/lookups/pages/lookup-page/lookup-page.component').then(m => m.LookupPageComponent),
});

/** Cadastros simples (departamentos, profissões, escolaridades e modalidades). */
export const SETTINGS_ROUTES: Route[] = [
  lookup('departamentos', 'departments', 'departamento', 'Departamentos', 'Departamentos dos funcionários'),
  lookup('profissoes', 'designations', 'profissão', 'Profissões', 'Profissões (cargos) dos funcionários'),
  lookup('escolaridades', 'schooling', 'escolaridade', 'Escolaridades', 'Níveis de escolaridade dos aprendizes'),
  lookup('modalidades', 'modalities', 'modalidade', 'Modalidades', 'Modalidades das turmas (presencial, híbrida, EAD)', true),
];

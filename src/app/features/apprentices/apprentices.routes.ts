import { Route } from '@angular/router';
import { PageData } from '../../shared/layouts/admin/layout.types';

/** Aprendizes: lista, cadastro, atualização cadastral, currículo e perfil. */
export const APPRENTICE_ROUTES: Route[] = [
  {
    path: 'aprendizes',
    data: { title: 'Aprendizes', subtitle: 'Aprendizes vinculados à empresa parceira' } satisfies PageData,
    loadComponent: () => import('./pages/apprentices-page/apprentices-page.component').then(m => m.ApprenticesPageComponent),
  },
  {
    path: 'aprendizes/novo',
    data: { title: 'Cadastrar aprendiz', subtitle: 'Dados pessoais, documentos, endereço e perfil socioeconômico' } satisfies PageData,
    loadComponent: () => import('./pages/apprentice-form-page/apprentice-form-page.component').then(m => m.ApprenticeFormPageComponent),
  },
  {
    path: 'aprendizes/atualizacao-cadastral',
    data: { title: 'Atualização cadastral', subtitle: 'Controle e histórico de alterações dos aprendizes' } satisfies PageData,
    loadComponent: () => import('./pages/apprentice-cadastral-page/apprentice-cadastral-page.component').then(m => m.ApprenticeCadastralPageComponent),
  },
  {
    path: 'aprendizes/:id/editar',
    data: { title: 'Editar aprendiz', subtitle: 'Dados pessoais, documentos, endereço e perfil socioeconômico' } satisfies PageData,
    loadComponent: () => import('./pages/apprentice-form-page/apprentice-form-page.component').then(m => m.ApprenticeFormPageComponent),
  },
  {
    path: 'aprendizes/:id/curriculo',
    data: { title: 'Currículo do aprendiz', subtitle: 'Criação, edição e visualização do currículo' } satisfies PageData,
    loadComponent: () => import('./pages/apprentice-resume-page/apprentice-resume-page.component').then(m => m.ApprenticeResumePageComponent),
  },
  {
    path: 'aprendizes/:id',
    data: { title: 'Perfil do Aprendiz', subtitle: 'Dados, contratos, turmas e ocorrências do aprendiz' } satisfies PageData,
    loadComponent: () => import('./pages/apprentice-profile-page/apprentice-profile-page.component').then(m => m.ApprenticeProfilePageComponent),
  },
];

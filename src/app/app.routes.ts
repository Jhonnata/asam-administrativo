import { Routes } from '@angular/router';
import { authGuard, guestGuard, permissionGuard } from './features/auth/guards/auth.guard';
import { LookupConfig } from './features/settings/lookup.models';

const lookup = (path: string, resource: string, singular: string, plural: string, subtitle: string, modality = false) => ({
  path: `cadastros/${path}`,
  canActivate: [permissionGuard],
  data: { title: plural, subtitle, module: 'settings', lookup: { resource, singular, plural, modality } satisfies LookupConfig } satisfies PageData & { lookup: LookupConfig },
  loadComponent: () => import('./features/settings/pages/lookup-page/lookup-page.component').then(m => m.LookupPageComponent),
});
import { AdminLayoutComponent } from './shared/layouts/admin/components/admin-layout/admin-layout.component';
import { CRUD_ROUTES } from './features/crud/crud.routes';
import { INTERVIEW_ROUTES } from './features/interviews/interviews.routes';
import { PageData } from './shared/layouts/admin/layout.types';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/pages/login-page/login-page.component').then(m => m.LoginPageComponent),
  },
  {
    path: '',
    component: AdminLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        data: { title: 'Visão geral', subtitle: 'Indicadores, gráficos e pontos de atenção do seu perfil' } satisfies PageData,
        loadComponent: () => import('./features/dashboard/pages/dashboard-page/dashboard-page.component').then(m => m.DashboardPageComponent),
      },
      {
        path: 'indicadores',
        canActivate: [permissionGuard],
        data: { title: 'Indicadores de ensino', subtitle: 'Contratos, encerramentos, perfil dos contratados e ausências, ano a ano', module: 'reports' } satisfies PageData,
        loadComponent: () => import('./features/dashboard/pages/teaching-indicators-page/teaching-indicators-page.component').then(m => m.TeachingIndicatorsPageComponent),
      },
      {
        path: 'usuarios',
        canActivate: [permissionGuard],
        data: { title: 'Usuários', subtitle: 'Contas de acesso, perfis e situação', module: 'users' } satisfies PageData,
        loadComponent: () => import('./features/users/pages/users-page/users-page.component').then(m => m.UsersPageComponent),
      },
      {
        path: 'permissoes',
        canActivate: [permissionGuard],
        data: { title: 'Permissões de usuários', subtitle: 'O que cada usuário pode ver e fazer em cada módulo', module: 'access-control' } satisfies PageData,
        loadComponent: () => import('./features/access/pages/permissions-page/permissions-page.component').then(m => m.PermissionsPageComponent),
      },
      {
        path: 'modulos',
        canActivate: [permissionGuard],
        data: { title: 'Módulos e ações', subtitle: 'Catálogo usado nas permissões e no menu', module: 'access-control' } satisfies PageData,
        loadComponent: () => import('./features/access/pages/modules-page/modules-page.component').then(m => m.ModulesPageComponent),
      },
      {
        path: 'perfis',
        canActivate: [permissionGuard],
        data: {
          title: 'Perfis', subtitle: 'Perfis do sistema antigo (ADM, COO, PTN...): o código decide o que cada um vê lá', module: 'access-control',
          lookup: { resource: 'access-profiles', singular: 'perfil', plural: 'Perfis', profile: true, module: 'access-control' } satisfies LookupConfig,
        } satisfies PageData & { lookup: LookupConfig },
        loadComponent: () => import('./features/settings/pages/lookup-page/lookup-page.component').then(m => m.LookupPageComponent),
      },
      {
        path: 'menu',
        canActivate: [permissionGuard],
        data: { title: 'Itens do menu', subtitle: 'Grupos, links e o módulo que libera cada item', module: 'access-control' } satisfies PageData,
        loadComponent: () => import('./features/access/pages/menu-page/menu-page.component').then(m => m.MenuPageComponent),
      },
      {
        path: 'funcionarios',
        canActivate: [permissionGuard],
        data: { title: 'Funcionários', subtitle: 'Equipe, departamentos, profissões e fotos', module: 'employees' } satisfies PageData,
        loadComponent: () => import('./features/employees/pages/employees-page/employees-page.component').then(m => m.EmployeesPageComponent),
      },
      {
        path: 'arquivos',
        canActivate: [permissionGuard],
        data: { title: 'Gerenciar arquivos', subtitle: 'Arquivos do site: imagens, PDFs e documentos', module: 'files' } satisfies PageData,
        loadComponent: () => import('./features/files/pages/file-manager-page/file-manager-page.component').then(m => m.FileManagerPageComponent),
      },
      // Antes do detalhe 'turmas/:id': a lista "Todas as turmas" virou a tela de Turmas do legado.
      { path: 'turmas/todas', redirectTo: 'turmas', pathMatch: 'full' },
      // Antes do detalhe 'processos-seletivos/:id', que também casaria com 'processos-seletivos/agenda'.
      ...INTERVIEW_ROUTES,
      ...CRUD_ROUTES,
      lookup('departamentos', 'departments', 'departamento', 'Departamentos', 'Departamentos dos funcionários'),
      lookup('profissoes', 'designations', 'profissão', 'Profissões', 'Profissões (cargos) dos funcionários'),
      lookup('escolaridades', 'schooling', 'escolaridade', 'Escolaridades', 'Níveis de escolaridade dos aprendizes'),
      lookup('modalidades', 'modalities', 'modalidade', 'Modalidades', 'Modalidades das turmas (presencial, híbrida, EAD)', true),
      {
        path: 'processos-seletivos',
        data: { title: 'Processos de triagem', subtitle: 'Processos disponíveis para acompanhamento' } satisfies PageData,
        loadComponent: () => import('./features/selection/pages/selection-processes-page/selection-processes-page.component').then(m => m.SelectionProcessesPageComponent),
      },
      {
        path: 'turmas',
        data: { title: 'Turmas', subtitle: 'Iniciação, Formação Continuada, Aprendizagem Profissional e aprendizes próximos de evoluir' } satisfies PageData,
        loadComponent: () => import('./features/classes/pages/classes-page/classes-page.component').then(m => m.ClassesPageComponent),
      },
      {
        path: 'minhas-turmas',
        data: { title: 'Minhas turmas', subtitle: 'Turmas do instrutor por modalidade' } satisfies PageData,
        loadComponent: () => import('./features/classes/pages/teacher-classes-page/teacher-classes-page.component').then(m => m.TeacherClassesPageComponent),
      },
      {
        path: 'aprendizes',
        data: { title: 'Aprendizes', subtitle: 'Aprendizes vinculados à empresa parceira' } satisfies PageData,
        loadComponent: () => import('./features/apprentices/pages/apprentices-page/apprentices-page.component').then(m => m.ApprenticesPageComponent),
      },
      {
        path: 'aprendizes/novo',
        data: { title: 'Cadastrar aprendiz', subtitle: 'Dados pessoais, documentos, endereço e perfil socioeconômico' } satisfies PageData,
        loadComponent: () => import('./features/apprentices/pages/apprentice-form-page/apprentice-form-page.component').then(m => m.ApprenticeFormPageComponent),
      },
      {
        path: 'aprendizes/atualizacao-cadastral',
        data: { title: 'Atualização cadastral', subtitle: 'Controle e histórico de alterações dos aprendizes' } satisfies PageData,
        loadComponent: () => import('./features/apprentices/pages/apprentice-cadastral-page/apprentice-cadastral-page.component').then(m => m.ApprenticeCadastralPageComponent),
      },
      {
        path: 'aprendizes/:id/editar',
        data: { title: 'Editar aprendiz', subtitle: 'Dados pessoais, documentos, endereço e perfil socioeconômico' } satisfies PageData,
        loadComponent: () => import('./features/apprentices/pages/apprentice-form-page/apprentice-form-page.component').then(m => m.ApprenticeFormPageComponent),
      },
      {
        path: 'aprendizes/:id/curriculo',
        data: { title: 'Currículo do aprendiz', subtitle: 'Criação, edição e visualização do currículo' } satisfies PageData,
        loadComponent: () => import('./features/apprentices/pages/apprentice-resume-page/apprentice-resume-page.component').then(m => m.ApprenticeResumePageComponent),
      },
      {
        path: 'aprendizes/:id',
        data: { title: 'Perfil do Aprendiz', subtitle: 'Dados, contratos, turmas e ocorrências do aprendiz' } satisfies PageData,
        loadComponent: () => import('./features/apprentices/pages/apprentice-profile-page/apprentice-profile-page.component').then(m => m.ApprenticeProfilePageComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];

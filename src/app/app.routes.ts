import { Routes } from '@angular/router';
import { ACCESS_ROUTES } from './features/access/access.routes';
import { ADMISSION_ROUTES } from './features/admission/admission.routes';
import { APPRENTICE_ROUTES } from './features/apprentices/apprentices.routes';
import { AUDIT_ROUTES } from './features/audit/audit.routes';
import { AUTH_ROUTES } from './features/auth/auth.routes';
import { authGuard } from './features/auth/guards/auth.guard';
import { CLASS_GROUP_ROUTES } from './features/class-groups/class-groups.routes';
import { CLASS_ROUTES } from './features/classes/classes.routes';
import { CONTRACT_ROUTES } from './features/contracts/contracts.routes';
import { COURSE_ROUTES } from './features/courses/courses.routes';
import { CRUD_ROUTES } from './features/crud/crud.routes';
import { DASHBOARD_ROUTES } from './features/dashboard/dashboard.routes';
import { EMPLOYEE_ROUTES } from './features/employees/employees.routes';
import { FILE_ROUTES } from './features/files/files.routes';
import { INTERVIEW_ROUTES } from './features/interviews/interviews.routes';
import { KNOWLEDGE_TEST_ROUTES } from './features/knowledge-tests/knowledge-tests.routes';
import { PARTNER_ROUTES } from './features/partners/partners.routes';
import { PERSONALITY_ROUTES } from './features/personality/personality.routes';
import { QUESTION_ROUTES } from './features/questions/questions.routes';
import { REPORT_ROUTES } from './features/reports/reports.routes';
import { SELECTION_ROUTES } from './features/selection/selection.routes';
import { SETTINGS_ROUTES } from './features/settings/settings.routes';
import { USER_ROUTES } from './features/users/users.routes';
import { AdminLayoutComponent } from './shared/layouts/admin/components/admin-layout/admin-layout.component';

export const routes: Routes = [
  ...AUTH_ROUTES,
  {
    path: '',
    component: AdminLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      // Antes do detalhe 'turmas/:id': a lista "Todas as turmas" virou a tela de Turmas do legado.
      { path: 'turmas/todas', redirectTo: 'turmas', pathMatch: 'full' },
      // Antes de SELECTION_ROUTES: o detalhe 'processos-seletivos/:id' também casaria com 'processos-seletivos/agenda'.
      ...INTERVIEW_ROUTES,
      ...DASHBOARD_ROUTES,
      ...USER_ROUTES,
      ...ACCESS_ROUTES,
      ...EMPLOYEE_ROUTES,
      ...FILE_ROUTES,
      ...CLASS_ROUTES,
      ...CLASS_GROUP_ROUTES,
      ...COURSE_ROUTES,
      ...QUESTION_ROUTES,
      ...KNOWLEDGE_TEST_ROUTES,
      ...PERSONALITY_ROUTES,
      ...PARTNER_ROUTES,
      ...CONTRACT_ROUTES,
      ...ADMISSION_ROUTES,
      ...SELECTION_ROUTES,
      ...APPRENTICE_ROUTES,
      ...REPORT_ROUTES,
      ...AUDIT_ROUTES,
      ...SETTINGS_ROUTES,
      ...CRUD_ROUTES,
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];

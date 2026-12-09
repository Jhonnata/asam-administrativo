import { Page, Request, Route } from '@playwright/test';
import { environment } from '../../src/environments/environment.development';

/** O mesmo endereço do build usado nos testes: tudo o que vai para ele é respondido aqui, sem chegar à API real. */
export const API = environment.apiUrl;
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
};

type Json = Record<string, unknown>;
type PermissionMap = Record<string, string[]>;

export interface Recorded { method: string; path: string; query: URLSearchParams; body: unknown }

const now = '2026-12-01T10:00:00-03:00';

/** Usuário logado nos testes: tudo liberado, perfil ADM. */
export const ME = { id: 1, name: 'Ana Admin', email: 'ana@asam.test', type: 'employee', employee_id: 10, partner_id: null, activated: true, deleted_at: null, legacy_profiles: [{ key: 'ADM', name: 'Administrador' }] };

export const ALL_PERMISSIONS: PermissionMap = {
  'users': ['view', 'create', 'update', 'delete'],
  'access-control': ['view', 'create', 'update', 'delete'],
  'employees': ['view', 'create', 'update', 'delete'],
  'settings': ['view', 'create', 'update', 'delete'],
  'apprentices': ['view'],
  'courses': ['view', 'create', 'update', 'delete'],
  'class-groups': ['view', 'create', 'update', 'delete'],
  'schools': ['view', 'create', 'update', 'delete'],
  'documents': ['view', 'create', 'update', 'delete'],
  'files': ['view'],
  'assessments': ['view', 'create', 'update', 'delete'],
  'classes': ['view', 'create', 'update', 'delete'],
  'contracts': ['view', 'create', 'update', 'delete'],
  'partners': ['view', 'create', 'update', 'delete'],
  'interviews': ['view', 'create', 'update', 'delete'],
  'admission-processes': ['view', 'create', 'update', 'delete'],
  'selection-processes': ['view', 'create', 'update', 'delete', 'approve'],
  'personality-tests': ['view', 'create', 'update', 'delete'],
  'site': ['view', 'create', 'update', 'delete'],
  'audit': ['view'],
  'workflows': ['view', 'create', 'update', 'delete'],
};

/** Menu como a API devolve (tabela nav já filtrada pelas permissões). */
/** Os catálogos de status da API (`grid/catalogs/{chave}`), como a migration os grava. */
const STATUS_CATALOGS: Record<string, [string, string, string][]> = {
  'class-status': [['opened', 'Aberto', '#3d6fa8'], ['inProgress', 'Em Andamento', '#d97706'], ['finished', 'Finalizado', '#059669'], ['waiting', 'Aguardando', '#94a3b8']],
  'class-subscriber-status': [['inProgress', 'Em Andamento', '#3d6fa8'], ['concluded', 'Concluído', '#059669'], ['incomplete', 'Incompleto', '#dc2626']],
  'contract-status': [['EA', 'Em Andamento', '#3d6fa8'], ['A', 'Aguardando', '#00897b'], ['E', 'Efetivação', '#059669'], ['TC', 'Término de Contrato', '#94a3b8']],
  'attendance-presence': [['present', 'Presente', '#059669'], ['absent', 'Ausente', '#dc2626'], ['pending', 'Sem registro', '#94a3b8']],
};

export function navigationFor(permissions: PermissionMap): Json[] {
  const link = (id: number, title: string, routerLink: string, module: string, icon = 'pli-gear') =>
    permissions[module] ? [{ id, title, icon, link: routerLink, module, actions: permissions[module], items: [] }] : [];
  const config = [
    ...link(38, 'Permissões', 'config/permissions', 'access-control', 'pli-firewall'),
    ...link(10, 'Departamentos', 'config/department', 'settings'),
    ...link(12, 'Escolaridades', 'config/education', 'settings'),
    ...link(13, 'Modalidades', 'config/modalities', 'settings'),
    ...link(11, 'Profissões', 'config/designation', 'settings'),
  ];
  const admin = [
    ...(config.length ? [{ id: 3, title: 'Configurações', icon: 'pli-gear', link: null, module: null, actions: [], items: config }] : []),
    ...link(37, 'Usuários', 'users', 'users', 'pli-male-female'),
    ...link(41, 'Funcionários', 'employees', 'employees', 'pli-suitcase'),
    ...link(14, 'Permissão Módulo', 'navigation', 'access-control', 'pli-shield'),
    ...link(64, 'Auditoria', 'audit', 'audit', 'pli-file-search'),
    ...link(50, 'Gerenciar Arquivos', 'filemanager', 'files', 'pli-folder-zip'),
  ];
  const academic = [
    ...(permissions['apprentices'] ? [{ id: 19, title: 'Aprendiz', icon: 'pli-students', link: null, module: null, actions: [], items: [
      { id: 20, title: 'Lista', icon: 'pli-students', link: 'apprentice/list', module: 'apprentices', actions: permissions['apprentices'], items: [] },
      { id: 21, title: 'Add / Edit', icon: 'pli-students', link: 'apprentice/legacy-only', module: 'apprentices', actions: permissions['apprentices'], items: [] },
    ] }] : []),
  ];
  return [
    ...(academic.length ? [{ id: 22, title: 'Acadêmico', icon: null, link: null, module: null, actions: [], items: academic }] : []),
    ...(admin.length ? [{ id: 2, title: 'Administrador', icon: 'pli-equalizer', link: null, module: null, actions: [], items: admin }] : []),
  ];
}

function page<T>(rows: T[], query: URLSearchParams) {
  const perPage = Number(query.get('per_page') ?? 15);
  const current = Number(query.get('page') ?? 1);
  const slice = rows.slice((current - 1) * perPage, current * perPage);
  return {
    data: slice,
    links: { first: null, last: null, prev: null, next: null },
    meta: { current_page: current, from: slice.length ? 1 : null, last_page: Math.max(1, Math.ceil(rows.length / perPage)), links: [], path: '', per_page: perPage, to: slice.length || null, total: rows.length },
  };
}

function filtered<T extends { name?: string | null; email?: string; activated?: boolean; deleted_at?: string | null }>(rows: T[], query: URLSearchParams): T[] {
  const q = (query.get('q') ?? '').toLowerCase();
  return rows.filter(row => {
    if (query.get('deleted') === '1') { if (!row.deleted_at) return false; } else if (row.deleted_at) return false;
    if (query.has('active') && row.activated !== (query.get('active') === '1')) return false;
    if (query.has('module_id') && String((row as Json)['module_id']) !== query.get('module_id')) return false;
    if (q && !`${row.name ?? ''} ${row.email ?? ''}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

const lookup = (id: number, name: string, activated = true, extra: Json = {}) => ({ id, name, activated, created_at: now, deleted_at: null, ...extra });
/** Item da tabela `nav` como o editor do menu recebe. */
const navItem = (id: number, parent: number | null, title: string, link: string | null, module: string | null) => ({
  id, parent_id: parent, title, icon: null, tags: null, link, order: id, activated: true, module_key: module, module_name: module, created_at: now, deleted_at: null,
});

/** API v2 em memória: responde como a Laravel e guarda cada pedido para conferência. */
/** Indicadores de ensino de um ano: 2025 com os números do relatório; os outros anos, derivados dele. */
export function teachingYear(year: number): Json {
  const thisYear = new Date().getFullYear();
  const shift = year - 2025;
  const month = (values: number[]) => values.map((value, index) => (year === thisYear && index > new Date().getMonth()) ? null : value + shift * 3);
  const started = month([38, 34, 46, 55, 54, 42, 44, 71, 72, 54, 31, 21]);
  const ended = month([37, 28, 32, 63, 32, 56, 31, 43, 33, 51, 38, 33]);
  const total = (values: (number | null)[]) => values.reduce<number>((acc, value) => acc + (value ?? 0), 0);
  return {
    year, hired: total(started), ended: total(ended),
    started_by_month: started, ended_by_month: ended, active_by_month: month([441, 438, 456, 479, 470, 480, 468, 508, 537, 558, 538, 521]),
    end_reasons: [['DC', 'Dispensa (cadeira)', 17], ['DI', 'Dispensa (insatisfação)', 71], ['E', 'Efetivação', 102], ['PIC', 'Pedido (insatisfação-cadeira)', 4], ['PI', 'Pedido (insatisfação)', 78], ['TC', 'Término de contrato', 205]]
      .map(([status, label, value]) => ({ status, label, total: (value as number) + shift })),
    gender: [{ key: 'F', label: 'Feminino', total: 330 + shift }, { key: 'M', label: 'Masculino', total: 229 + shift }, { key: 'O', label: 'LGBTQIA+', total: 2 }],
    age: [[16, 37], [17, 164], [18, 218], [19, 94], [20, 30], [21, 17], [22, 2]].map(([age, value]) => ({ age, total: value + shift })),
    absences_by_module: [{ key: 'dpp1', label: 'DPP1', total: 713 + shift }, { key: 'dpp2', label: 'DPP2', total: 849 }, { key: 'dpp3', label: 'DPP3', total: 588 }, { key: 'employability', label: 'Empregabilidade', total: 849 }],
    initiation_absences: [{ class: String(292 + shift * 8), total: 28 }, { class: String(295 + shift * 8), total: 123 }],
  };
}

export class MockApi {
  readonly requests: Recorded[] = [];
  permissions: PermissionMap = structuredClone(ALL_PERMISSIONS);
  preferences: Record<string, Json> = {};
  /** Estrutura das tabelas (me/grid-preferences/{tabela}). */
  gridPreferences: Record<string, Json> = {};
  /** Comentários e atividades das linhas (grid/comments, grid/activities), como a v2 guarda. */
  gridEntries: Json[] = [];
  users: Json[] = [
    ME,
    { id: 2, name: 'Bruno Coordenação', email: 'bruno@asam.test', type: 'employee', employee_id: 11, partner_id: null, activated: true, deleted_at: null, legacy_profiles: [{ key: 'COO', name: 'Coordenação' }] },
    { id: 3, name: 'Carla Inativa', email: 'carla@asam.test', type: 'employee', employee_id: null, partner_id: null, activated: false, deleted_at: null, legacy_profiles: [{ key: 'DEP', name: 'Departamento' }] },
  ];
  userPermissions: Record<number, PermissionMap> = { 2: { users: ['view'] }, 3: {} };
  modules: Json[] = [
    { key: 'users', name: 'Usuários', description: null, sort_order: 1, is_active: true, actions: ['view', 'create', 'update', 'delete'] },
    { key: 'access-control', name: 'Controle de acesso', description: 'Permissões e módulos', sort_order: 2, is_active: true, actions: ['view', 'create', 'update', 'delete'] },
    { key: 'employees', name: 'Funcionários', description: null, sort_order: 3, is_active: true, actions: ['view', 'create', 'update', 'delete'] },
    { key: 'settings', name: 'Cadastros auxiliares', description: null, sort_order: 4, is_active: true, actions: ['view', 'create', 'update', 'delete'] },
    { key: 'reports', name: 'Relatórios', description: null, sort_order: 5, is_active: true, actions: ['view', 'export'] },
  ];
  actions: Json[] = [
    { key: 'view', name: 'Ver', description: null }, { key: 'create', name: 'Criar', description: null },
    { key: 'update', name: 'Alterar', description: null }, { key: 'delete', name: 'Excluir', description: null },
    { key: 'approve', name: 'Aprovar', description: null }, { key: 'export', name: 'Exportar', description: null },
  ];
  /** Recursos genéricos (cadastros do módulo acadêmico etc.): GET lista, POST, PATCH, DELETE, restore. */
  resources: Record<string, Json[]> = {
    'site/sliders': [{ id: 1, order: 1, name: 'Slide de boas-vindas', title: 'Aprenda e trabalhe', template: 'full-image', activated: true, created_at: now, deleted_at: null }],
    'site/menu': [{ id: 1, order: 1, title: 'Quem somos', router_link: '/quem-somos', parent: 0, activated: true, created_at: now, deleted_at: null }],
    'site/faqs': [{ id: 1, order: 1, category: 'Geral', question: 'Quem pode ser aprendiz?', answer: 'Jovens de 14 a 24 anos.', show_home: true, activated: true, created_at: now, deleted_at: null }],
    'site/testimonials': [{ id: 1, order: 1, name: 'Maria Souza', text: 'Mudou minha vida.', rate: 5, show_site: true, activated: true, created_at: now, deleted_at: null }],
    'site/partners': [{ id: 1, name: 'Parceiro Vitrine', image: 'http://x/y.png', description: 'Apoia o programa.', emphasis: false, activated: true, created_at: now, deleted_at: null }],
    'site/pages': [{ id: 1, title: 'Política de privacidade', slug: 'privacidade', activated: true, created_at: now, deleted_at: null }],
    news: [{ id: 1, title: 'ASAM abre vagas', slug: 'asam-abre-vagas', created_by: 'Ana', activated: true, created_at: now, deleted_at: null }],
    audit: [{ id: 1, action: 'UPDATE', module: 'Apprentices', table: 'apprentice', record_id: '10', user: { id: 1, name: 'Ana Admin' }, origin: 'api', occurred_at_local: '01/02/2026 10:00', fields: [{ name: 'phone', before: '1', after: '2', before_state: null, after_state: null, masked: false }], activated: true, deleted_at: null }],
    'selection-processes': [{ id: 1, name: 'Triagem 2026', shift: 'matutino', started_at: '2026-01-01', ended_at: '2026-12-31', current_status: 'inProgress', current_step: 1, private: false, unlimited_places: true, male_places: 0, female_places: 0, lgbt_places: 0, admission_process_id: 1, activated: true, created_at: now, deleted_at: null }],
    applicants: [{ id: 31, name: 'MARIA CANDIDATA', email: 'maria@example.test', cpf: '555.666.777-88', activated: true, created_at: now, deleted_at: null }, { id: 32, name: 'MARCOS CANDIDATO', email: 'marcos@example.test', cpf: '999.888.777-66', activated: true, created_at: now, deleted_at: null }],
    interviews: [{ id: 1, subject: 'Entrevista inicial', type: 'online', attendance_date: '2026-03-10 14:00:00', description: 'Conversa inicial', person: { kind: 'applicant', name: 'BEATRIZ CANDIDATA', cpf: '111.222.333-44' }, created_by: 'Liliane', updated_by: 'Sara', step_name: 'Entrevista', tag: 'info', attended: false, activated: true, created_at: now, deleted_at: null }],
    reports: [{ id: 1, name: 'Aprendizes por empresa', description: 'Contagem por parceiro', activated: true, updated_at: now, created_at: now, deleted_at: null, columns: [{ key: 'partner', title: 'Empresa' }, { key: 'total', title: 'Total' }], filters: [{ type: 'datepicker-range', field1: 'from', field2: 'to', label: 'Período' }] }],
    'admission-steps': [{ id: 3, name: 'Prova online', icon: null, description: null, activated: true, deleted_at: null }],
    classes: [{ id: 1, name: 'Turma Manhã 2026', identifier: 'TM26', course_id: 1, course_name: 'Aprendizagem Profissional', module_id: null, status: 'inProgress', started_at: '2026-02-01', ended_at: null, day_of_week: 'SEGUNDA', workload: 400, offered_places: 30, activated: true, created_at: now, deleted_at: null }, { id: 2, name: 'TURMA 3ª A', identifier: 'T202702-0001A', course_id: 1, course_name: 'Aprendizagem Profissional', module_id: 1, status: 'opened', started_at: '2027-02-01', ended_at: '2027-06-30', day_of_week: null, workload: 400, offered_places: 30, minimum_grades: 60.5, only_with_contract: false, ambiance: false, description: null, activated: true, created_at: now, deleted_at: null }],
    'attendance-sheets': [{ id: 1, class_id: 1, class_name: 'Turma Manhã 2026', subject_name: 'Comunicação', kind: 'lesson', title: null, date: '2026-03-02', totals: { subscribers: 20, present: 18, absent: 2 } }],
    'attendance-sheets/absences': [{ id: 1, date: '2026-03-02', class_name: 'Turma Manhã 2026', subject_name: 'Comunicação', apprentice: { id: 5, name: 'DAVI FALTOSO' }, reason_absence: 'Doença', justified: null }],
    exams: [{ id: 1, class_id: 1, name: 'Prova de comunicação', subject_name: 'Comunicação', performed_at: '2026-04-10', grade: 10, subscribers: 20, graded: 5, published: true }],
    workflows: [{ id: 1, name: 'Evolução de turma', description: null, status: 'active', nodes: 4, tracked_apprentices: 12, updated_at: now, created_at: now, deleted_at: null }],
    'complementary-activities': [],
    occurrences: [{ id: 1, apprentice_id: 5, apprentice_name: 'DAVI FALTOSO', class_name: 'Turma Manhã 2026', subject_name: 'Comunicação', pendencies: ['Atividade 1'], note: 'Sem entrega', created_at: now, deleted_at: null }],
    forms: [{ id: 1, name: 'Termo de imagem', status: 'draft', version: 1, requires_approval: true, allow_correction: true, updated_at: now, created_at: now, deleted_at: null }],
    classifications: [{ id: 1, name: 'SOCIOEMOCIONAL', abbreviation: 'SE', description: 'Habilidades socioemocionais', activated: true, created_at: now, deleted_at: null }],
    subjects: [{ id: 1, name: 'Comunicação', description: '<p class="MsoNormal"><b>Fala</b> e escrita</p>', activated: true, created_at: now, deleted_at: null }, { id: 2, name: 'Cidadania', description: 'Direitos e deveres', activated: true, created_at: now, deleted_at: null }],
    courses: [{ id: 1, name: 'Aprendizagem Profissional', modality_id: 1, modality: { id: 1, name: 'Presencial', uuid: 'P' }, certificate_id: 1, evolves_to_id: null, duration: 400, duration_theoretical: 200, duration_practical: 200, activated: true, created_at: now, deleted_at: null, subjects: [{ id: 1, name: 'Comunicação', description: null, workload: null, classifications: [{ id: 1, name: 'SOCIOEMOCIONAL', abbreviation: 'SE', performance: 70 }] }] }],
    'class-groups': [{ id: 1, name: 'Grupo 2026', identifier: 'G26', description: 'Turmas de 2026', status: 'inProgress', course_id: 1, course_name: 'Aprendizagem Profissional', evolves_to_id: null, activated: true, created_at: now, deleted_at: null }],
    lessons: [{ id: 1, name: 'Ética no trabalho', description: null, updated_by: 'Ana', activated: true, created_at: now, deleted_at: null, teacher_ids: [] }],
    certificates: [{ id: 1, name: 'Certificado padrão', template: 'Certificamos…', position: 'center', image: null, image_url: null, activated: true, created_at: now, deleted_at: null }],
    schools: [{ id: 1, name: 'ESCOLA ESTADUAL CENTRAL', phone: '1133334444', address_city: 'São Paulo', address_state: 'SP', activated: true, created_at: now, deleted_at: null, contacts: [] }],
    'document-categories': [{ id: 1, name: 'Contratos', visible_to_apprentice: true, visible_to_partner: false, activated: true, created_at: now, deleted_at: null }],
    partners: [{ id: 1, name: 'EMPRESA PARCEIRA', corporate_name: 'EMPRESA PARCEIRA LTDA', cnpj: '12.345.678/0001-90', branch_type: 'Matriz', address: 'Rua A', address_number: '10', address_city: 'São Paulo', address_state: 'SP', billing_quota_value: 250, billing_due_day: 10, billing_payment_method: 'BOLETO', activated: true, created_at: now, deleted_at: null, contacts: [] }],
    contracts: [{ id: 1, apprentice_id: 1, partner_id: 1, status: 'EA', department: 'Comercial', payroll: false, started_at: '2026-02-01', ended_at: null, activated: true, created_at: now, deleted_at: null, note: null,
      classes: [{ id: 1, name: 'Turma Manhã 2026', identifier: 'TM26' }], legacy_classes: [],
      apprentice: { id: 1, name: 'CARLA APRENDIZ', cpf: '123.456.789-09', photo_url: null, ra: '16826', rg: '12.345.678-9', social_name: null },
      partner: { id: 1, name: 'EMPRESA PARCEIRA', corporate_name: 'PARCEIRA', cnpj: '12.345.678/0001-90', uuid: 458, address: 'Rua A, 10, São Paulo' } }],
    'admission-processes': [{ id: 1, name: 'Admissão 2026', description: null, steps: [{ step_id: 1, order: 1, name: 'Inscrição', icon: null, description: null }, { step_id: 2, order: 2, name: 'Entrevista', icon: null, description: null }], activated: true, created_at: now, deleted_at: null }],
    questions: [{ id: 1, name: 'Qual é a capital do Brasil?', description: null, style: 'radio', grade: 1, activated: true, created_at: now, deleted_at: null, usage: {}, issues: [], alternatives: [{ id: 1, order: 1, description: '**Brasília**', is_correct: true, activated: true, answered: false }] }],
    'knowledge-tests': [{ id: 1, name: 'Prova de português', description: null, score: 10, timeout: '01:00:00', published: true, activated: true, created_at: now, deleted_at: null, summary: { question_count: 1, locked: false } }],
    'personality-tests': [{ id: 1, name: 'DISC 2026', description: null, type: 'DISC', published: false, activated: true, created_at: now, deleted_at: null, summary: { question_count: 0, process_links: 0, locked: false } }],
    'personality-questions': [{ id: 1, description: 'Prefiro trabalhar em equipe', type: 'DISC', test_count: 1, locked: false, activated: true, created_at: now, deleted_at: null, alternatives: [{ id: 11, text: 'Competitivo', trait: 'D', score: 1 }, { id: 12, text: 'Persuasivo', trait: 'I', score: 2 }, { id: 13, text: 'Paciente', trait: 'S', score: 3 }, { id: 14, text: 'Detalhista', trait: 'C', score: 4 }] }],
    'personality-traits': [{ id: 1, trait: 'D', min_score: 0, max_score: 30, message: 'Perfil calmo', description: 'Dominância', activated: true }],
    games: [{ id: 1, name: 'Jornada do Trabalho', description: null, style: 'quiz', view: 'default', score: 100, published: false, activated: true, created_at: now, deleted_at: null }],
    quizzes: [{ id: 1, name: 'Quiz de ética', description: null, score: 10, timeout: null, published: true, activated: true, created_at: now, deleted_at: null }],
    canvas: [{ id: 1, name: 'Mapa de empatia', description: null, score: 5, published: false, activated: true, created_at: now, deleted_at: null }],
    assessments: [{ id: 1, name: 'Prova de entrada', description: null, multiple_choice: true, published: false, grade: 10, activated: true, created_at: now, deleted_at: null }],
  };
  /** Recursos filhos (`pai/{id}/filho`): lista, cria, altera e remove. */
  subs: Record<string, Json[]> = {
    'selection-processes/1/subscribers': [{ number: '2026-0001', applicant: { id: 7, name: 'BEATRIZ CANDIDATA', social_name: null, email: 'beatriz@example.test', cpf: '111.222.333-44', cell_phone: '(11) 98888-7777' }, gender: 'F', birthdate: '2008-03-10', enrolled_at: now, status: 'inProgress', approved_at: null, apprentice_id: null, current_step: 2, current_step_name: 'Entrevista', passage: { approved: false, disapproved: false, next_step_id: 11 }, steps: [{ step_id: 9, order: 1, name: 'Inscrição', passed: true, approved: true }, { step_id: 10, order: 2, name: 'Entrevista', passed: true, approved: false }, { step_id: 11, order: 3, name: 'Prova online', passed: false }], interviews: { opened: [], finished: [] }, other_processes: [], knowledge_tests: [], personality_tests: [] }],
    'selection-processes/1/interviews': [],
    'classes/1/subscribers': [{ apprentice: { id: 5, name: 'DAVI FALTOSO', cpf: '555.666.777-88', ra: 'RA5', gender: 'M', email: 'davi@example.test', photo_url: null }, status: 'inProgress', concluded: false, concluded_at: null,
      class_time: null, contract_workload: '6H', contracts: [{ id: 1, partner: 'EMPRESA PARCEIRA', started_at: '2026-01-05', ended_at: '2027-04-04', status: 'EA' }],
      attendance: { total_sheets: 10, marked: 6, attended: 5, average_marked: 60, average_attended: 50, average_absent: 10, workload_hours: 8 },
      classes: [{ id: 1, identifier: 'TM26', name: 'Turma Manhã 2026' }, { id: 2, identifier: 'TT25', name: 'Turma Tarde 2025' }],
      lessons: [{ id: 1, name: 'Oratória', activated: true, concluded: false }] }],
    'classes/1/classrooms': [{ id: 9, class_id: 1, subject_id: 1, subject_name: 'Comunicação', employee_name: 'PROF. ANA', workload: 40, minimum_grade: 6 }],
    'classes/1/lessons': [{ lesson_id: 1, classroom_id: 9, name: 'Oratória', subject_name: 'Comunicação', workload: 4, upcoming_attendance_sheets: 0 }],
    'partners/1/documents': [{ id: 1, name: 'Contrato social', category: { id: 1, name: 'Contratos' }, source: 'asam', size: 20480, created_at: now, download_url: 'http://files.test/x.pdf' }],
    'partners/1/contacts': [{ id: 1, name: 'RITA RH', kinship: 'Gerente', email: 'rita@empresa.test', cell_phone: '11988887777', mailing: true, activated: true }],
    'partners/1/billing': [{ id: 1, title: 'Cota de janeiro', due_at: '2026-01-10', total_value: 500, payment_method: 'BOLETO', status: 'ENVIADO' }],
    'partners/1/occurrences': [],
    'schools/1/contacts': [],
    'contracts/1/vacations': [{ id: 1, contract_id: 1, partner: 'EMPRESA PARCEIRA', class: 'Turma Manhã 2026', type: 'vacation', status: 'finished', started_at: '2026-07-01', ended_at: '2026-07-15', note: 'Férias de julho', created_at: now }],
    'questions/1/alternatives': [{ id: 1, order: 1, description: 'Brasília', is_correct: true, activated: true, answered: false }],
    'knowledge-tests/1/questions': [{ question_id: 1, name: 'Qual é a capital do Brasil?', style: 'radio', order: 1, score: 1, published: true }],
    'quizzes/1/questions': [],
    'personality-tests/1/questions': [],
  };
  lookups: Record<string, Json[]> = {
    departments: [lookup(1, 'PEDAGÓGICO'), lookup(2, 'ADMINISTRATIVO'), lookup(3, 'ANTIGO', false)],
    designations: [lookup(1, 'Instrutor'), lookup(2, 'Analista')],
    schooling: [lookup(1, 'Ensino Médio'), lookup(2, 'Ensino Superior')],
    modalities: [lookup(1, 'Presencial', true, { description: 'Na sede', uuid: 'P' }), lookup(2, 'EAD', true, { description: null, uuid: 'EAD' })],
    'access-profiles': [
      lookup(2, 'Administrador', true, { description: 'Administra a aplicação', uuid: 'ADM', users_count: 2 }),
      lookup(3, 'Financeiro', true, { description: null, uuid: 'FIN', users_count: 0 }),
    ],
    'navigation-items': [
      navItem(2, null, 'Administrador', null, null),
      navItem(37, 2, 'Usuários', 'users', 'users'),
      navItem(3, 2, 'Configurações', null, null),
      navItem(10, 3, 'Departamentos', 'config/department', 'settings'),
      navItem(90, 2, 'Sem tela', 'legado/antigo', null),
    ],
  };
  apprentices: Json[] = [
    { id: 1, name: 'CARLA APRENDIZ', social_name: null, ra: '2026001', cpf: '123.456.789-09', email: 'carla@aprendiz.test', birthdate: '2008-05-10', cell_phone: '11999990000', activated: true, created_at: now, updated_at: now, deleted_at: null, photo: null, photo_url: null, photo_thumb_url: null, education_id: 1, interest_area: ['TI'],
      contracts: [{ id: 7, partner_id: 3, partner: 'EMPRESA PARCEIRA', status: 'EA', department: 'RH', started_at: '2026-02-01', ended_at: null }],
      classes: [{ id: 5, identifier: 'T1', name: 'TURMA 2026', status: 'inProgress', concluded: false }] },
  ];
  /** Abas do perfil do aprendiz: apprentices/{id}/{aba}. */
  apprenticeTabs: Record<string, Json[]> = {
    contacts: [{ id: 30, name: 'MARIA RESPONSÁVEL', kinship: 'Mãe', email: null, phone: null, cell_phone: '11988887777', department_name: null }],
    contracts: [{ id: 7, partner_id: 3, partner: 'EMPRESA PARCEIRA', status: 'EA', department: 'RH', length: null, payroll: false, started_at: '2026-02-01', ended_at: null, note: null }],
    schools: [], documents: [], resumes: [],
  };
  employees: Json[] = [
    { id: 10, name: 'Ana Admin', activated: true, created_at: now, deleted_at: null, employee_number: '001', department_id: 2, department_name: 'ADMINISTRATIVO', designation_id: 2, designation_name: 'Analista', photo: null, photo_url: null, photo_thumb_url: null },
    { id: 11, name: 'Bruno Coordenação', activated: true, created_at: now, deleted_at: null, employee_number: '002', department_id: 1, department_name: 'PEDAGÓGICO', designation_id: 1, designation_name: 'Instrutor', photo: null, photo_url: null, photo_thumb_url: null },
  ];
  /** Resposta forçada para um "MÉTODO caminho" (ex.: erro de validação). */
  overrides = new Map<string, { status: number; body: unknown }>();
  private nextId = 100;
  private performanceDescription: string | null = null;

  async install(page: Page): Promise<void> {
    await page.route(`${API}**`, route => this.handle(route));
  }

  last(method: string, path: string): Recorded | undefined {
    return [...this.requests].reverse().find(request => request.method === method && request.path === path);
  }

  private async handle(route: Route): Promise<void> {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    const url = new URL(request.url());
    const path = url.pathname.replace('/api/v2/', '');
    const method = request.method();
    const body = this.body(request);
    this.requests.push({ method, path, query: url.searchParams, body });
    const override = this.overrides.get(`${method} ${path}`);
    const [status, json] = override ? [override.status, override.body] : this.respond(method, path, url.searchParams, body as Json);
    if (status === 204) return route.fulfill({ status, headers: CORS });
    return route.fulfill({ status, headers: CORS, json });
  }

  private body(request: Request): unknown {
    try { return request.postDataJSON(); } catch { return request.postData(); }
  }

  private respond(method: string, path: string, query: URLSearchParams, body: Json): [number, unknown] {
    const segments = path.split('/');
    const [first, second, third, fourth] = segments;
    const [resource, id, sub] = first === 'site' ? [`site/${second}`, third, fourth] : segments;

    if (path === 'auth/login') {
      if (body['password'] !== 'senha-certa1') return [401, { error: { code: 'UNAUTHENTICATED', message: 'E-mail ou senha inválidos.' }, request_id: 'x' }];
      return [200, { data: { token_type: 'Bearer', access_token: 'access-1', expires_in: 900, refresh_token: 'refresh-1', refresh_expires_in: 86400, user: ME } }];
    }
    if (path === 'auth/refresh') return [200, { data: { token_type: 'Bearer', access_token: 'access-2', expires_in: 900, refresh_token: 'refresh-2', refresh_expires_in: 86400, user: ME } }];
    if (path === 'auth/logout') return [204, null];
    if (path === 'auth/me') return [200, { data: ME }];
    if (path === 'me/navigation') return [200, { data: navigationFor(this.permissions) }];
    if (path === 'reports/teaching-indicators') {
      const year = Number(query.get('year') ?? new Date().getFullYear());
      return [200, { data: { year, previous_year: year - 1, generated_at: now, current: teachingYear(year), previous: teachingYear(year - 1) } }];
    }
    if (path === 'me/permissions') return [200, { data: { modules: this.permissions } }];
    if (path === 'file-manager') return [200, { data: { configured: true, url: 'about:blank#gerenciador' } }];
    if (path.startsWith('me/grid-preferences/')) {
      const table = path.slice('me/grid-preferences/'.length);
      if (method === 'PATCH') this.gridPreferences[table] = body;
      return [200, { data: this.gridPreferences[table] ?? null }];
    }
    if (path.startsWith('grid/catalogs/') && method === 'GET') {
      const catalog = STATUS_CATALOGS[segments[2]];
      return catalog ? [200, { data: { id: segments[2], name: segments[2], status: catalog.map(([value, text, color]) => ({ guid: `${segments[2]}-${value.toLowerCase()}`, text, value, class: color })) } }] : [404, { message: 'Catálogo não encontrado.' }];
    }
    if (path.startsWith('grid/')) {
      const kind = segments[1] === 'comments' ? 'comment' : 'activity';
      if (method === 'DELETE') { this.gridEntries = this.gridEntries.filter(entry => String(entry['id']) !== segments[2]); return [200, { data: { id: segments[2] } }]; }
      if (method === 'POST') {
        const { id: _temporary, author: _author, created_at: _created, ...sent } = body as Record<string, Json>;
        const entry = { ...sent, id: String(this.nextId++), kind, parent_row_id: sent['parent_row_id'] ?? '', author: ME.name, created_at: new Date().toISOString(), can_delete: kind === 'comment' };
        this.gridEntries.push(entry);
        return [201, { data: entry }];
      }
      const scope = (entry: Json) => entry['kind'] === kind && entry['table_key'] === query.get('table_key') && entry['row_id'] === query.get('row_id') && entry['parent_row_id'] === (query.get('parent_row_id') ?? '');
      return [200, { data: this.gridEntries.filter(scope).map(({ kind: _kind, ...entry }) => entry) }];
    }
    if (path.startsWith('me/preferences/')) {
      const key = path.slice('me/preferences/'.length);
      if (method === 'PUT') this.preferences[key] = (body as Json)['value'] as Json;
      return [200, { data: { key, value: this.preferences[key] ?? {}, updated_at: null } }];
    }
    if (path === 'profiles') return [200, { data: [{ key: 'ADM', name: 'Administrador', description: null }, { key: 'COO', name: 'Coordenação', description: null }, { key: 'DEP', name: 'Departamento', description: null }] }];
    if (path === 'modules' && method === 'GET') return [200, { data: query.get('active') === '1' ? this.modules.filter(m => m['is_active']) : this.modules }];
    if (path === 'actions' && method === 'GET') return [200, { data: this.actions }];
    if (resource === 'modules' && method === 'PATCH') {
      const module = this.modules.find(m => m['key'] === id)!;
      Object.assign(module, body);
      return [200, { data: module }];
    }
    if (resource === 'modules' && method === 'POST') {
      const module = { description: null, sort_order: 0, is_active: true, ...body };
      this.modules.push(module);
      return [201, { data: module }];
    }

    if (resource === 'users' && sub === 'permissions') {
      const userId = Number(id);
      if (method === 'PUT') {
        const before = this.userPermissions[userId] ?? {};
        const after = (body['permissions'] ?? {}) as PermissionMap;
        this.userPermissions[userId] = after;
        const diff = (a: PermissionMap, b: PermissionMap) => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, v.filter(x => !(b[k] ?? []).includes(x))]).filter(([, v]) => (v as string[]).length));
        return [200, { data: { user_id: userId, modules: after, added: diff(after, before), removed: diff(before, after) } }];
      }
      return [200, { data: { user_id: userId, modules: this.userPermissions[userId] ?? {} } }];
    }

    if (path.endsWith('/info')) return [200, { data: { total: 1, male: 0, female: 1, lgbt: 0, concluded: 0, total_partners: 2, total_contracts: 3, active_contracts: 1, in_progress: 1, waiting: 0, overdue: 0, opened: 0, finished: 0 } }];
    if (method === 'GET' && /^apprentices\/\d+\/resumes$/.test(path)) {
      return [200, { data: [{ id: 1, apprentice_id: 5, selected_theme: 'azul', selected_template: 'classico', is_primary: true, data: { personal: { fullName: 'DAVI FALTOSO', email: 'davi@asam.org', phone: '11999990000' }, experiences: [], education: { academic: [], courses: [] }, skills: ['Excel'] } }] }];
    }
    if (resource === 'apprentices' && id && sub === 'overview') {
      const tabs = this.apprenticeTabs;
      const apprentice = this.apprentices.find(row => String(row['id']) === id) ?? null;
      return [200, { data: { apprentice, education_name: 'ENSINO MÉDIO', contracts: tabs['contracts'], classes: apprentice?.['classes'] ?? [], schools: tabs['schools'], contacts: tabs['contacts'], complementary_activities: [] } }];
    }
    if (resource === 'courses' && id && sub === 'subjects') {
      const course = (this.resources['courses'] ?? []).find(row => String(row['id']) === id);
      const curriculum = (course?.['subjects'] ?? []) as Json[];
      const subjectId = Number(path.split('/')[3]);
      if (method === 'GET') return [200, { data: curriculum }];
      if (method === 'PUT') {
        const subject = (this.resources['subjects'] ?? []).find(row => row['id'] === subjectId);
        if (subject && !curriculum.some(row => row['id'] === subjectId)) curriculum.push({ id: subjectId, name: subject['name'], description: subject['description'], workload: null, classifications: [] });
        if (course) course['subjects'] = curriculum;
        return [204, null];
      }
      if (method === 'DELETE') { if (course) course['subjects'] = curriculum.filter(row => row['id'] !== subjectId); return [204, null]; }
    }
    const classify = /^subjects\/(\d+)\/courses\/(\d+)\/classifications(?:\/(\d+))?$/.exec(path);
    if (classify) {
      const course = (this.resources['courses'] ?? []).find(row => row['id'] === Number(classify[2]));
      const subject = ((course?.['subjects'] ?? []) as Json[]).find(row => row['id'] === Number(classify[1]));
      const list = (subject?.['classifications'] ?? []) as Json[];
      const classificationId = Number(classify[3]);
      if (method === 'POST') { const created = { id: this.nextId++, name: body['name'], abbreviation: body['abbreviation'], performance: body['performance'] }; list.push(created); if (subject) subject['classifications'] = list; return [201, { data: created }]; }
      if (method === 'PUT') {
        const known = (this.resources['classifications'] ?? []).find(row => row['id'] === classificationId);
        const current = list.find(row => row['id'] === classificationId);
        if (current) current['performance'] = body['performance'];
        else list.push({ id: classificationId, name: known?.['name'], abbreviation: known?.['abbreviation'], performance: body['performance'] });
        if (subject) subject['classifications'] = list;
        return [204, null];
      }
      if (method === 'DELETE') { if (subject) subject['classifications'] = list.filter(row => row['id'] !== classificationId); return [204, null]; }
    }
    if (method === 'GET' && path === 'applicants/search') {
      const cpf = (query.get('cpf') ?? '').replace(/\D/g, '');
      const email = query.get('email') ?? '';
      const rows = (this.resources['applicants'] ?? []).filter(row => (cpf && String(row['cpf']).replace(/\D/g, '') === cpf) || (email && row['email'] === email));
      return [200, { data: rows }];
    }
    if (resource === 'apprentices' && id && sub) {
      const tab = this.apprenticeTabs[sub] ?? [];
      if (method === 'POST') { const created = { id: this.nextId++, ...body }; tab.push(created); return [201, { data: created }]; }
      if (method === 'GET') return [200, { data: tab, meta: { current_page: 1, per_page: tab.length, total: tab.length, last_page: 1 } }];
    }
    // Inscrição pelo CPF: a API devolve o resultado, não a linha da lista (que viria com o candidato completo).
    if (method === 'POST' && path === 'selection-processes/1/subscribers') return [201, { data: { created: true, number: '2026-0002', applicant: { id: 8, name: 'NOVA CANDIDATA' } } }];
    if (method === 'POST' && /\/(approve|disapprove|next-step|finalize)$/.test(path)) return [200, { data: { succeeded: 1, failed: 0, results: [] } }];
    if (method === 'POST' && path === 'admission-processes/1/steps') {
      const process = this.resources['admission-processes'][0];
      const known = this.resources['admission-steps'].find(step => step['id'] === body['step_id']);
      (process['steps'] as Json[]).push({ step_id: body['step_id'] ?? 50, order: body['order'], name: known?.['name'] ?? body['name'], icon: body['icon'] ?? null, description: body['description'] ?? null });
      return [201, { data: process }];
    }
    if (method === 'PATCH' && /^admission-processes\/1\/steps\/\d+$/.test(path)) {
      const process = this.resources['admission-processes'][0];
      const step = (process['steps'] as Json[]).find(item => String(item['step_id']) === path.split('/').pop());
      if (step) Object.assign(step, body);
      return [200, { data: process }];
    }
    if (path === 'selection-processes/1/overview' && method === 'GET') {
      const steps = [
        { step_id: 9, order: 1, name: 'Inscrição', description: '<p>Preencha o cadastro.</p>', executed: true, executed_at: '2026-02-01 10:00:00' },
        { step_id: 10, order: 2, name: 'Entrevista', description: '<p>Conversa com a equipe.</p>', executed: false, executed_at: null },
        { step_id: 11, order: 3, name: 'Prova online', description: null, executed: false, executed_at: null },
      ];
      return [200, { data: { process: { ...this.resources['selection-processes'][0], admission_process_name: 'Admissão padrão' }, has_enrollments: true, steps, current_step: steps[1], next_step: steps[2],
        subscribers: { total: 12, male: 5, female: 6, lgbt: 1, in_current_step: 4 }, available: { total: 8, male: 5, female: 4, lgbt: 1 } } }];
    }
    if (path === 'classes/1/initiation' && method === 'GET') return [200, { data: { class: { id: 1, name: 'Turma Manhã 2026' }, max_total: 10, activities: [{ subject_id: 1, name: 'Dinâmica', max_grade: 10 }], apprentices: [{ apprentice_id: 5, name: 'DAVI FALTOSO', ra: 'RA5', activities: [{ subject_id: 1, name: 'Dinâmica', grade: 7 }], psychosocial_observation: null, average: 7, average_percent: 70 }] } }];
    if (path === 'attendance-sheets/absences' && method === 'GET') return [200, page(this.resources['attendance-sheets/absences'], query)];
    /* Como a API: incluir uma questão no teste devolve a lista do teste, na ordem. */
    if (method === 'POST' && /^personality-tests\/\d+\/questions$/.test(path)) {
      const list = this.subs[path] ?? (this.subs[path] = []);
      const question = (this.resources['personality-questions'] ?? []).find(row => row['id'] === body['question_id']);
      list.push({ question_id: body['question_id'], order: body['order'] ?? list.length + 1, description: question?.['description'] ?? '', activated: true });
      return [201, { data: list }];
    }
    /* Tela de Turmas do legado: aprendizes próximos de evoluir, rotinas, duplicar, avaliações, currículos e testes de personalidade. */
    if (method === 'GET' && path === 'classes/promotions/upcoming') {
      return [200, { data: [{ apprentice_id: 5, name: 'DAVI FALTOSO', cpf: '555.666.777-88', email: null, photo: null, class_id: 1, class_name: 'Turma Manhã 2026', day_of_week: 'SEGUNDA', evolute_to: 'Turma Tarde 2026 (SEGUNDA)', average: 90, kind: 'company' }] }];
    }
    if (method === 'POST' && path === 'classes/promotions') return [200, { data: { preview: false, concluded: 2, apprentices: [{ outcome: 'promoted' }] } }];
    if (method === 'POST' && path === 'classes/clone') return [201, { data: [] }];
    if (method === 'GET' && path === 'knowledge-tests/class-applications') {
      return [200, { data: [{ uuid: 'app-1', knowledge_id: 1, test_name: 'Prova de português', class_id: 1, classroom_id: 9, subject_id: 1, subject_name: 'Comunicação', lesson_id: null, lesson_name: null, start_at: null, finish_at: null, activated: true, subscribers: 0, finished: 0 }], meta: { current_page: 1, per_page: 200, total: 1, last_page: 1 } }];
    }
    if (method === 'PATCH' && path === 'classrooms/9') return [200, { data: { id: 9, ...body } }];
    if (method === 'DELETE' && /^classes\/1\/classrooms\/9\/lessons\/\d+$/.test(path)) return [204, null];
    if (method === 'GET' && path === 'classes/1/personality-attempts/export') {
      return [200, { data: [{ id: 1, status: 'completed', cpf: '555.666.777-88', answers: 10, test: { id: 1, name: 'Interesses' }, apprentice: { id: 5, name: 'DAVI FALTOSO' }, result: { averages: { Social: 80 }, combinations: {} } }], meta: { total: 1, active_apprentices: 1 } }];
    }
    /* Rotinas e importação da tela de Contratos. */
    if (method === 'POST' && path === 'contracts/status-sync') return [200, { data: { changes: [{ from: 'A', to: 'EA', count: 2 }, { from: 'EA', to: 'TC', count: 1 }] } }];
    if (method === 'POST' && path === 'classes/status-sync') {
      return [200, { data: { result_sets: [[{ step: 'inicio', eventTime: '2026-03-02 08:00:00' }], [{ apprenticeId: 5, apprenticeName: 'DAVI FALTOSO', classId: 1, className: 'Turma Manhã 2026', sheetId: 3, attendanceDate: '2026-03-02' }]] } }];
    }
    /* Overview da turma: totais, temas do aprendiz, presença de uma lista, boletim e testes de personalidade. */
    if (method === 'GET' && path === 'classes/1/overview') {
      return [200, { data: { class: this.resources['classes'][0], certificate_template_id: null, totals: { classrooms: 1, exams: 1, attendance_sheets: 7, upcoming_attendance_sheets: 2, subscribers: { total: 3, female: 1, male: 2, others: 0 } } } }];
    }
    if (method === 'PUT' && /^classes\/1\/subscribers\/\d+\/lessons\/\d+$/.test(path)) return [204, null];
    if (method === 'GET' && path === 'attendance-sheets/1/subscribers') {
      return [200, { data: [{ apprentice: { id: 5, name: 'DAVI FALTOSO', cpf: '555.666.777-88', email: null, ra: 'RA5', activated: true, photo_url: null }, present: null, justified: null, contract: null, occurrences: [], interviews: [], class_time: null, contract_workload: null, note: null, reason_absence: null }] }];
    }
    if (method === 'PATCH' && /^attendance-sheets\/1\/subscribers(\/\d+)?$/.test(path)) return [204, null];
    // Boletim e desempenho do aprendiz na turma (`performance` traz mais dados do aprendiz).
    const cardPath = /^classes\/1\/subscribers\/(\d+)\/(report-card|performance)$/.exec(path);
    if (method === 'GET' && cardPath) {
      const id = Number(cardPath[1]);
      const row = (this.subs['classes/1/subscribers'] as any[]).find(item => item.apprentice.id === id);
      if (!row) return [404, { message: 'Aprendiz não encontrado.' }];
      const full = cardPath[2] === 'performance';
      const card: Record<string, unknown> = {
        apprentice: full
          ? { id, name: row.apprentice.name, ra: row.apprentice.ra, cpf: row.apprentice.cpf, email: row.apprentice.email, cell_phone: '(11) 98888-7777', photo_url: null, address: 'Rua das Flores', address_number: '10', address_city: 'SAO PAULO', interest_area: ['ADMINISTRATIVO', 'TECNOLOGIA'], study_area: ['GESTAO'] }
          : { id, name: row.apprentice.name, ra: row.apprentice.ra },
        class: { id: 1, name: 'Turma Manhã 2026', course_name: 'Aprendizagem Profissional', course_hours: 400, started_at: '2026-03-02', ended_at: '2026-12-18', day_of_week: 'Segunda' },
        enrollment: { status: 'inProgress', concluded: false, concluded_at: null, contract_workload: '6H', issued_certificate: false, issued_certificate_at: null },
        frequency: { total_sheets: 10, marked: 6, attended: 5, average_marked: 60, average_attended: 50, average_absent: 10, workload_hours: 8 },
        general: { average: 7.5, performance: 75 },
        classrooms: [
          { classroom_id: 9, subject_name: 'Comunicação', approved: null, note: null, average: 7.5, performance: 75, concept: { name: 'Bom', abbreviation: 'B', description: 'Demonstra bom domínio da comunicação.' }, average_marked: 60, average_attended: 50, average_absent: 10,
            exams: [{ name: 'Prova de comunicação', type: 'knowledge', score: 8, finished_at: '2026-04-10 10:00:00', performed_at: '2026-04-10' }, { name: 'Redação', type: 'exam', score: 7, finished_at: null, performed_at: '2026-05-10' }],
            sheets: [{ id: 1, name: 'Apresentação pessoal', date: '2026-03-02', status: 'present', justified: null }, { id: 2, name: 'Currículo', date: '2026-03-09', status: 'absent', justified: 'Atestado' }, { id: 3, name: 'Entrevista', date: '2099-03-16', status: 'pending', justified: null }] },
          { classroom_id: 10, subject_name: 'Informática', approved: true, note: null, average: 4, performance: 40, concept: { name: 'Insuficiente', abbreviation: 'I', description: 'Precisa reforçar os conteúdos.' }, average_marked: 100, average_attended: 100, average_absent: 0, exams: [], sheets: [] },
        ],
        topics: [{ lesson_id: 1, name: 'Comunicação não violenta', activated: true, present: true, concluded: true }],
      };
      if (full) Object.assign(card, { education_name: 'Ensino médio completo', performance_description: this.performanceDescription, certificate_template_id: null });
      return [200, { data: card }];
    }
    if (method === 'PATCH' && /^classes\/1\/subscribers\/\d+$/.test(path)) {
      this.performanceDescription = (body as Record<string, any>)["performance_description"] ?? null;
      return [204, null];
    }
    if (method === 'GET' && path === 'classes/1/personality-attempts') return [200, { data: [{ test_id: 1, test_name: 'DISC 2026', type: 'DISC', applied_date: '2026-03-02', applied_at: '2026-03-02 09:00:00', apprentices: 3, completed: 1, attempt_ids: [1] }], meta: { total: 1 } }];
    if (method === 'GET' && path === 'classes/1/personality-attempts/apprentices') return [200, { data: [{ id: 1, uuid: 'att-1', status: 'completed', test: { id: 1, name: 'DISC 2026', type: 'DISC' }, apprentice: { id: 5, name: 'DAVI FALTOSO', email: 'davi@example.test' } }], meta: { total: 1 } }];
    if (method === 'GET' && path === 'personality-attempts/1') return [200, { data: { id: 1, status: 'completed', result: { averages: { D: 20 }, messages: [{ trait: 'D', score: 20, message: 'Perfil calmo' }] } } }];
    if (method === 'POST' && path === 'classes/1/personality-attempts') return [201, { data: { created: 3 } }];
    if (method === 'POST' && path === 'classes/conclude-continuing') return [200, { data: { dry_run: false, concluded: 3 } }];
    if (method === 'POST' && path === 'contracts/import') return [200, { data: { dry_run: false, inserted: 1, updated: 0, restored: 1, unchanged: 0, rejected: [{ sheet: 'Contratos', line: 3, message: 'CPF não encontrado.' }] } }];
    if (method === 'GET' && /^apprentices\/\d+\/classes$/.test(path)) return [200, { data: [{ id: 1, identifier: 'TM26', name: 'Turma Manhã 2026', status: 'inProgress' }] }];
    const subKey = segments.slice(0, 3).join('/');
    if (segments.length >= 3 && this.subs[subKey]) {
      const list = this.subs[subKey];
      const key = list.length && list[0]['question_id'] !== undefined ? 'question_id' : 'id';
      if (segments.length === 3 && method === 'POST') { const created = { id: this.nextId++, activated: true, ...body }; list.push(created); return [201, { data: created }]; }
      if (segments.length === 3) return [200, { data: list, meta: { current_page: 1, per_page: 15, total: list.length, last_page: 1 } }];
      const row = list.find(item => String(item[key]) === segments[3]);
      if (!row) return [404, { error: { code: 'NOT_FOUND', message: 'Não encontrado.' }, request_id: 'x' }];
      if (method === 'PATCH' || method === 'PUT') { Object.assign(row, body); return [200, { data: row }]; }
      if (method === 'DELETE') { list.splice(list.indexOf(row), 1); return [204, null]; }
    }
    /* Totais por dia e etiqueta (visão de ano da agenda). */
    if (path === 'interviews/summary' && method === 'GET') {
      const totals = new Map<string, number>();
      for (const row of this.resources['interviews'] ?? []) {
        const date = String(row['attendance_date']).slice(0, 10);
        if (date < String(query.get('from')) || date > String(query.get('to'))) continue;
        const key = date + '|' + String(row['tag'] ?? 'default');
        totals.set(key, (totals.get(key) ?? 0) + 1);
      }
      return [200, { data: [...totals].map(([key, total]) => { const [date, tag] = key.split('|'); return { date, tag, total }; }) }];
    }
    /* Como a API: a lista de entrevistas exige o período (from e to) ou outro filtro. */
    if (path === 'interviews' && method === 'GET' && !(query.get('from') && query.get('to'))) {
      return [422, { error: { code: 'VALIDATION_ERROR', message: 'Informe o período (from e to) ou outro filtro.', details: { from: ['Informe o período (from e to) ou outro filtro.'] } }, request_id: 'x' }];
    }
    const collections: Record<string, Json[]> = { users: this.users, employees: this.employees, apprentices: this.apprentices, ...this.lookups, ...this.resources };
    const rows = collections[resource];
    if (!rows) return [404, { error: { code: 'NOT_FOUND', message: 'Não encontrado.' }, request_id: 'x' }];

    if (!id) {
      if (method === 'POST') {
        const created = { id: this.nextId++, activated: true, created_at: now, deleted_at: null, ...body };
        if (resource === 'users') Object.assign(created, { type: 'employee', partner_id: null, legacy_profiles: [{ key: body['legacy_profile'], name: null }] });
        rows.push(created);
        return [201, { data: created }];
      }
      let list = filtered(rows as { name?: string; activated?: boolean; deleted_at?: string | null }[], query) as Json[];
      if (query.get('department_id')) list = list.filter(row => row['department_id'] === Number(query.get('department_id')));
      if (query.get('designation_id')) list = list.filter(row => row['designation_id'] === Number(query.get('designation_id')));
      if (query.get('all') === '1') return [200, { data: list }];
      return [200, page(list, query)];
    }

    const row = rows.find(item => item['id'] === Number(id));
    if (!row) return [404, { error: { code: 'NOT_FOUND', message: 'Não encontrado.' }, request_id: 'x' }];
    if (sub === 'restore') { row['deleted_at'] = null; return [200, { data: row }]; }
    if (method === 'GET') return [200, { data: row }];
    if (method === 'PATCH') { Object.assign(row, body); return [200, { data: row }]; }
    if (method === 'DELETE') { row['deleted_at'] = now; return [204, null]; }
    return [405, { error: { code: 'METHOD_NOT_ALLOWED', message: 'Método não permitido.' }, request_id: 'x' }];
  }
}

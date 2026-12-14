import { CrudConfig, CrudField, CrudOption } from '@shared/crud/models/crud.models';

const DAYS: CrudOption[] = ['SEGUNDA', 'TERÇA', 'QUARTA', 'QUINTA', 'SEXTA', 'SABADO'].map(day => ({ id: day, text: day === 'SABADO' ? 'Sábado' : day.charAt(0) + day.slice(1).toLowerCase() }));

const CLASS_FIELDS: CrudField[] = [
  { key: 'name', label: 'Nome', required: true, maxlength: 100 },
  { key: 'course_id', label: 'Curso', type: 'select', required: true, source: { resource: 'courses', text: 'name' }, span: 1 },
  { key: 'module_id', label: 'Grupo de turmas', type: 'select', nullable: true, source: { resource: 'class-groups', text: 'name' }, span: 1 },
  { key: 'started_at', label: 'Início', type: 'date', required: true, span: 1 },
  { key: 'ended_at', label: 'Término', type: 'date', nullable: true, span: 1 },
  { key: 'status', label: 'Situação', type: 'select', catalog: 'class-status', default: 'opened', span: 1 },
  { key: 'day_of_week', label: 'Dia da semana', type: 'select', options: DAYS, nullable: true, span: 1 },
  { key: 'offered_places', label: 'Vagas', type: 'number', min: 0, default: 0, span: 1 },
  { key: 'male_places', label: 'Vagas masculinas', type: 'number', min: 0, default: 0, span: 1 },
  { key: 'female_places', label: 'Vagas femininas', type: 'number', min: 0, default: 0, span: 1 },
  { key: 'minimum_grades', label: 'Nota mínima', type: 'number', min: 0, nullable: true, span: 1 },
  { key: 'only_with_contract', label: 'Só aprendizes com contrato', type: 'switch', default: false },
  { key: 'ambiance', label: 'Ambientação', type: 'switch', default: false },
  { key: 'description', label: 'Descrição', type: 'textarea', nullable: true },
  { key: 'activated', label: 'Ativa', type: 'switch', default: true },
];


/**
 * Abas da tela de Turmas do legado (`Classes/Views/list.php`): Turma (com o dia da semana), Identificador, Curso,
 * Início e Término (editáveis na linha), Status e as ações Editar, Deletar, Extrair Currículos, Ver Turma e o detalhe
 * com disciplinas, temas e avaliações. Cadastro e edição pelo formulário do legado.
 */
export const CLASSES_LIST: CrudConfig = {
  resource: 'classes', module: 'classes', tableKey: 'admin-classes-v1', singular: 'turma', plural: 'Turmas', feminine: true, appearance: 'soft',
  status: false, exportable: true, noDataText: 'Nenhuma turma encontrada.',
  columns: [
    { key: 'name', label: 'Turma', minWidth: 280, sort: 'name', get: row => `${row['name']}${row['day_of_week'] ? ` - (${row['day_of_week']})` : ''}` },
    { key: 'identifier', label: 'Identificador', width: '130px', align: 'center' },
    { key: 'course_name', label: 'Curso', minWidth: 300 },
    { key: 'started_at', label: 'Início', width: '120px', align: 'center', sort: 'started_at', inline: 'date' },
    { key: 'ended_at', label: 'Término', width: '120px', align: 'center', inline: 'date' },
    { key: 'status', label: 'Status', catalog: 'class-status', width: '120px', align: 'center' },
  ],
  fields: CLASS_FIELDS,
  form: () => import('../../classes/components/class-form/class-form.component').then(m => m.ClassFormComponent),
  rowActions: [
    { label: 'Disciplinas, temas e avaliações', icon: 'folders', action: 'update', size: 'w60', title: row => `Turma: ${row['name']}`, component: () => import('../../classes/components/class-structure/class-structure.component').then(m => m.ClassStructureComponent) },
    { label: 'Extrair Currículos', icon: 'download', run: (row, ctx) => import('../../classes/class-exports').then(m => m.exportClassResumes(ctx.get, row)) },
    { label: 'Ver Turma', icon: 'book', route: row => ['/turmas', row['id']] },
  ],
  asideSize: 'w50',
};

/** Todas as turmas: cadastro completo; "Abrir" leva ao detalhe (inscritos, disciplinas, aulas, listas de presença e provas). */
export const CLASSES: CrudConfig = {
  resource: 'classes', module: 'classes', tableKey: 'admin-classes-all-v1', singular: 'turma', plural: 'Turmas', feminine: true, appearance: 'soft',
 
  columns: [
    { key: 'name', label: 'Turma', minWidth: 260, sort: 'name' },
    { key: 'course_name', label: 'Curso', minWidth: 220 },
    { key: 'identifier', label: 'Identificador', width: '130px' },
    { key: 'started_at', label: 'Início', kind: 'date', width: '120px', sort: 'started_at' },
    { key: 'status', label: 'Situação', catalog: 'class-status', width: '140px', align: 'center' },
  ],
  fields: CLASS_FIELDS,
  filters: [
    { param: 'status', label: 'Situação', catalog: 'class-status' },
    { param: 'course_id', label: 'Curso', source: { resource: 'courses', text: 'name' } },
    { param: 'day_of_week', label: 'Dia', options: DAYS },
  ],
  rowActions: [{ label: 'Abrir', icon: 'open', route: row => ['/turmas', row['id']] }],
  asideSize: 'w60',
};

/** Controle de faltas: ausências de todas as turmas, com o motivo e a justificativa. */
export const ABSENCES: CrudConfig = {
  resource: 'attendance-sheets/absences', module: 'classes', tableKey: 'admin-absences-v1', singular: 'falta', plural: 'Controle de faltas', feminine: true,
  status: false, readOnly: true, noCreate: true, noDataText: 'Nenhuma falta encontrada.',
  idKey: 'apprentice.id',
  columns: [
    { key: 'date', label: 'Data', kind: 'date', width: '120px' },
    { key: 'apprentice', label: 'Aprendiz', minWidth: 240, get: row => row['apprentice']?.name },
    { key: 'class_name', label: 'Turma', minWidth: 200 },
    { key: 'subject_name', label: 'Disciplina', minWidth: 180 },
    { key: 'reason_absence', label: 'Motivo', minWidth: 180 },
    { key: 'justified', label: 'Justificativa', minWidth: 220 },
  ],
  fields: [],
};

import { CrudColumn, CrudConfig, CrudField, CrudOption, CrudRow, DetailConfig } from './crud.models';

const SHIFTS: CrudOption[] = [{ id: 'matutino', text: 'Matutino' }, { id: 'vespertino', text: 'Vespertino' }, { id: 'noturno', text: 'Noturno' }, { id: 'diurno', text: 'Diurno' }];
const SHIFT_LABEL = Object.fromEntries(SHIFTS.map(s => [s.id, s.text]));
const PROCESS_STATUS: Record<string, { label: string; tone: string }> = {
  opened: { label: 'Aberto', tone: 'b' }, inProgress: { label: 'Em andamento', tone: 'g' }, finished: { label: 'Finalizado', tone: 'n' },
};
const ENROLL_STATUS: Record<string, { label: string; tone: string }> = { inProgress: { label: 'Em andamento', tone: 'b' }, approved: { label: 'Aprovado', tone: 'g' } };


/** "Nascidos em": o ano ou o intervalo de meses (MM/AAAA), como o `birthdateFormatter` do legado. */
export function birthRule(row: CrudRow): string {
  if (row['birth_year']) return String(row['birth_year']);
  const month = (value: unknown) => (typeof value === 'string' && value ? `${value.slice(5, 7)}/${value.slice(0, 4)}` : '');
  if (!row['first_birth_month']) return '—';
  return row['second_birth_month'] ? `${month(row['first_birth_month'])} a ${month(row['second_birth_month'])}` : month(row['first_birth_month']);
}

/** Processos seletivos (a lista "Triagem" do admin antigo): edição direta do nome, das datas e das chaves Privado/Ativo. */
export const SELECTION_PROCESSES: CrudConfig = {
  resource: 'selection-processes', module: 'selection-processes', tableKey: 'admin-selection-processes-all-v2', singular: 'processo seletivo', plural: 'Processos seletivos',
  columns: [
    { key: 'name', label: 'Triagem', minWidth: 280, sort: 'name', inline: 'text' },
    { key: 'started_at', label: 'Início', kind: 'date', width: '130px', sort: 'started_at', inline: 'date' },
    { key: 'ended_at', label: 'Término', kind: 'date', width: '130px', sort: 'ended_at', inline: 'date' },
    { key: 'birth', label: 'Nascidos em', width: '160px', get: birthRule },
    { key: 'shift', label: 'Turno', width: '110px', get: row => SHIFT_LABEL[row['shift']] ?? row['shift'] },
    { key: 'places', label: 'Vagas', width: '100px', align: 'center', get: row => (row['unlimited_places'] ? 'Ilimitadas' : row['offered_places']) },
    { key: 'current_status', label: 'Status', kind: 'tone', map: PROCESS_STATUS, width: '130px', align: 'center' },
    { key: 'private', label: 'Privado', kind: 'bool', width: '100px', align: 'center', inline: 'switch' },
  ],
  fields: [{ key: 'name', label: 'Nome', required: true, maxlength: 100 }],
  form: () => import('../selection/selection-process-form.component').then(m => m.SelectionProcessFormComponent),
  tools: [
    { label: 'Encontrar cadastro', module: 'apprentices', size: 'w40', component: () => import('../selection/find-applicant.component').then(m => m.FindApplicantComponent) },
    { label: 'Localizações', route: '/processos-seletivos/localizacoes' },
  ],
  toggleActive: true,
  filters: [
    { param: 'status', label: 'Situação', options: [{ id: 'opened', text: 'Abertos' }, { id: 'inProgress', text: 'Em andamento' }, { id: 'finished', text: 'Finalizados' }] },
    { param: 'shift', label: 'Turno', options: SHIFTS },
    { param: 'private', label: 'Acesso', options: [{ id: 'false', text: 'Públicos' }, { id: 'true', text: 'Privados' }] },
  ],
  rowActions: [{ label: 'Abrir', icon: 'open', route: row => ['/processos-seletivos', row['id']] }],
  asideSize: 'w60',
};

/** Localizações: bairros com a faixa de CEP e a zona, que limitam quem pode se inscrever (as "Localizações" do legado). */
export const SELECTION_REGIONS: CrudConfig = {
  resource: 'selection-processes/regions', module: 'selection-processes', tableKey: 'admin-selection-regions-v1', singular: 'localização', plural: 'Localizações', feminine: true,
  status: false, hardDelete: true,
  noDataText: 'Nenhuma localização cadastrada.',
  columns: [
    { key: 'name', label: 'Bairro', minWidth: 240, inline: 'text' },
    { key: 'initial_cep', label: 'CEP inicial', width: '130px', inline: 'text' },
    { key: 'final_cep', label: 'CEP final', width: '130px', inline: 'text' },
    { key: 'region', label: 'Zona', width: '160px', inline: 'text' },
  ],
  fields: [
    { key: 'name', label: 'Bairro', required: true, maxlength: 255, hint: 'Ex.: Vila Mariana' },
    { key: 'region', label: 'Zona', required: true, maxlength: 50, hint: 'Em maiúsculas; use hífen no lugar de espaço (ex.: ZONA-SUL).', write: value => String(value ?? '').trim().toUpperCase().replace(/\s+/g, '-') },
    { key: 'initial_cep', label: 'CEP inicial', required: true, mask: 'cep', span: 1 },
    { key: 'final_cep', label: 'CEP final', required: true, mask: 'cep', span: 1 },
  ],
  rowName: row => String(row['name']),
  asideSize: 'w40',
};

const INTERVIEW_TYPES: CrudOption[] = [{ id: 'presencial', text: 'Presencial' }, { id: 'online', text: 'Online' }, { id: 'telefone', text: 'Telefone' }, { id: 'segunda-fase', text: 'Segunda fase' }];
const INTERVIEW_TAGS: Record<string, { label: string; tone: string }> = {
  success: { label: 'Concluída', tone: 'g' }, warning: { label: 'Pendente', tone: 'a' }, info: { label: 'Agendada', tone: 'b' }, danger: { label: 'Atrasada', tone: 'r' },
  purple: { label: 'Reagendada', tone: 'b' }, default: { label: 'Aberta', tone: 'n' }, dark: { label: 'Encerrada', tone: 'n' },
};

const INTERVIEW_COLUMNS: CrudColumn[] = [
  { key: 'attendance_date', label: 'Quando', kind: 'datetime', width: '160px', sort: 'attendance_date' },
  { key: 'person', label: 'Quem', minWidth: 240, get: row => row['person']?.name },
  { key: 'subject', label: 'Assunto', minWidth: 220 },
  { key: 'type', label: 'Tipo', width: '130px', get: row => INTERVIEW_TYPES.find(t => t.id === row['type'])?.text ?? row['type'] },
  { key: 'step_name', label: 'Etapa', width: '150px' },
  { key: 'tag', label: 'Situação', kind: 'tone', map: INTERVIEW_TAGS, width: '130px' },
  { key: 'attended', label: 'Compareceu', kind: 'bool', width: '120px', align: 'center' },
];

/** Etiquetas das entrevistas: a chave é a que a API grava (`tag`); nomes e cores seguem o calendário do admin antigo. */
export const INTERVIEW_SWATCHES: { id: string; text: string; color: string }[] = [
  { id: 'purple', text: 'Reagendada', color: '#a83fb9' },
  { id: 'success', text: 'Concluída', color: '#7cc243' },
  { id: 'warning', text: 'Pendente', color: '#ffa90a' },
  { id: 'info', text: 'Agendada', color: '#1fa0ee' },
  { id: 'danger', text: 'Atrasada', color: '#f0443a' },
  { id: 'default', text: 'Aberta', color: '#e3e7ea' },
  { id: 'dark', text: 'Encerrada', color: '#363f4a' },
];

const INTERVIEW_FIELDS: CrudField[] = [
  { key: 'subject', label: 'Assunto', required: true, maxlength: 255 },
  { key: 'type', label: 'Tipo', type: 'select', options: INTERVIEW_TYPES, default: 'presencial', span: 1 },
  { key: 'attendance_date', label: 'Data e hora', type: 'datetime', required: true, span: 1 },
  { key: 'url', label: 'Link da reunião', type: 'url', nullable: true },
  { key: 'tag', label: 'Etiqueta', type: 'swatch', swatches: INTERVIEW_SWATCHES, default: 'purple' },
  { key: 'description', label: 'Descrição', type: 'textarea', required: true },
  { key: 'note', label: 'Observação', type: 'textarea', nullable: true },
  { key: 'follow_up', label: 'Acompanhamento', type: 'textarea', nullable: true },
  { key: 'send_email', label: 'Avisar por e-mail', type: 'switch', default: true },
  { key: 'show_to_apprentice', label: 'Mostrar ao aprendiz', type: 'switch', default: false },
  { key: 'show_in_record', label: 'Mostrar na ficha', type: 'switch', default: false },
];

/** Agenda geral de entrevistas e agendamentos (a criação parte do candidato, da inscrição ou do aprendiz). */
export const INTERVIEWS: CrudConfig = {
  resource: 'interviews', module: 'interviews', tableKey: 'admin-interviews-v1', history: 'admin-interviews', singular: 'entrevista', plural: 'Agenda de entrevistas', feminine: true,
  status: false, noCreate: true,
  columns: INTERVIEW_COLUMNS,
  fields: [
    ...INTERVIEW_FIELDS.map(field => ({ ...field, onlyCreate: undefined })),
    { key: 'info_status', label: 'Status', type: 'select', nullable: true, options: [{ id: 'RN', text: 'Retorno negativo' }, { id: 'RP', text: 'Retorno positivo' }], span: 1 } as CrudField,
    { key: 'attended', label: 'Compareceu', type: 'switch', default: false } as CrudField,
  ],
  filters: [
    { param: 'status', label: 'Situação', options: [{ id: 'open', text: 'Em aberto' }, { id: 'overdue', text: 'Atrasadas' }, { id: 'done', text: 'Concluídas' }] },
    { param: 'mine', label: 'Responsável', options: [{ id: 1, text: 'Somente as minhas' }] },
  ],
  rowName: row => String(row['subject'] ?? row['id']),
  asideSize: 'w50',
};

/** Entrevistas de um processo seletivo. */
export const PROCESS_INTERVIEWS: CrudConfig = {
  ...INTERVIEWS, resource: 'selection-processes/:id/interviews', tableKey: 'admin-selection-process-interviews-v1', noDataText: 'Nenhuma entrevista neste processo.', readOnly: true, filters: [],
};

export const SELECTION_PROCESS_DETAIL: DetailConfig = {
  resource: 'selection-processes', module: 'selection-processes',
  title: row => row['name'], subtitle: row => `${SHIFT_LABEL[row['shift']] ?? ''} · ${row['unlimited_places'] ? 'vagas ilimitadas' : `${(row['male_places'] ?? 0) + (row['female_places'] ?? 0) + (row['lgbt_places'] ?? 0)} vagas`}`,
  back: { label: 'Processos seletivos', route: '/processos-seletivos/lista' },
  /** O painel próprio mostra situação, período, etapas, vagas por gênero e as ações (como a Triagem - Overview do admin antigo). */
  summary: [],
  panel: () => import('./process-overview.component').then(m => m.ProcessOverviewComponent),
  tabs: [
    /** Gerenciar inscrições do admin antigo: por gênero e, em cada etapa, aguardando e selecionados, com ações em lote. */
    { key: 'subscribers', label: 'Gerenciar inscrições', component: () => import('../selection/process-subscribers.component').then(m => m.ProcessSubscribersComponent) },
    { key: 'interviews', label: 'Entrevistas', crud: PROCESS_INTERVIEWS, module: 'interviews' },
  ],
  edit: SELECTION_PROCESSES,
};

/**
 * Entrevista para inscrições de um processo, numa etapa (botões "Agendar" e "Agendar Entrevista | Etapa N" do
 * Gerenciar inscrições). As inscrições e a etapa vão no corpo pelo `extra` do formulário.
 */
export const PROCESS_INTERVIEW_CREATE: CrudConfig = {
  ...INTERVIEWS,
  resource: 'selection-processes/:id/interviews',
  noCreate: false,
  fields: INTERVIEW_FIELDS.filter(field => !['note', 'follow_up', 'show_to_apprentice', 'show_in_record'].includes(field.key))
    .map(field => (field.key === 'description' ? { ...field, label: 'Mensagem (vai no corpo do e-mail)' } : field)),
};

/** Novo agendamento (clique ou cartão arrastado no calendário): para um candidato ou para um aprendiz. */
export const INTERVIEW_CREATE: CrudConfig = {
  ...INTERVIEWS,
  noCreate: false,
  fields: [
    {
      key: 'person', label: 'Candidato ou aprendiz', type: 'autocomplete', required: true, span: 2, hint: 'Digite o nome (ou o CPF) para pesquisar e escolha na lista.',
      autocomplete: [
        { group: 'Candidato', kind: 'applicant', resource: 'applicants', textOf: row => String(row['name']), subOf: row => String(row['cpf'] ?? '') },
        { group: 'Aprendiz', kind: 'apprentice', resource: 'apprentices', textOf: row => String(row['name']), subOf: row => String(row['ra'] ?? row['cpf'] ?? '') },
      ],
      expand: value => (value ? { [value.kind === 'apprentice' ? 'apprentice_ids' : 'applicant_ids']: [Number(value.id)] } : {}),
    },
    ...INTERVIEW_FIELDS.filter(field => !['note', 'follow_up', 'show_to_apprentice', 'show_in_record'].includes(field.key)),
  ],
};

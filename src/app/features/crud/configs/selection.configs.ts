import { CrudConfig, CrudOption, CrudRow } from '@shared/crud/models/crud.models';

const SHIFTS: CrudOption[] = [{ id: 'matutino', text: 'Matutino' }, { id: 'vespertino', text: 'Vespertino' }, { id: 'noturno', text: 'Noturno' }, { id: 'diurno', text: 'Diurno' }];
const SHIFT_LABEL = Object.fromEntries(SHIFTS.map(s => [s.id, s.text]));
const PROCESS_STATUS: Record<string, { label: string; tone: string }> = {
  opened: { label: 'Aberto', tone: 'b' }, inProgress: { label: 'Em andamento', tone: 'g' }, finished: { label: 'Finalizado', tone: 'n' },
};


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
  form: () => import('../../selection/components/selection-process-form/selection-process-form.component').then(m => m.SelectionProcessFormComponent),
  tools: [
    { label: 'Encontrar cadastro', module: 'apprentices', size: 'w40', component: () => import('../../selection/components/find-applicant/find-applicant.component').then(m => m.FindApplicantComponent) },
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
    { key: 'region', label: 'Zona', required: true, maxlength: 50, suggest: { resource: 'selection-processes/regions', title: 'Zonas já cadastradas', textOf: row => String(row['region'] ?? ''), unique: true }, hint: 'Em maiúsculas; use hífen no lugar de espaço (ex.: ZONA-SUL).', write: value => String(value ?? '').trim().toUpperCase().replace(/\s+/g, '-') },
    { key: 'initial_cep', label: 'CEP inicial', required: true, mask: 'cep', span: 1 },
    { key: 'final_cep', label: 'CEP final', required: true, mask: 'cep', span: 1 },
  ],
  rowName: row => String(row['name']),
  asideSize: 'w40',
};

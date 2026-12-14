import { CrudColumn, CrudConfig, CrudField, DetailConfig } from '@shared/crud/models/crud.models';
import { PARTNER_DOCUMENTS } from './documents.configs';
import { ADDRESS_FIELDS, SCHOOLS, UF_OPTIONS } from './crud.configs';

const date = (key: string, label: string): CrudColumn => ({ key, label, kind: 'date', width: '130px' });
const switchOn = (label = 'Ativo'): CrudField => ({ key: 'activated', label, type: 'switch', default: true });

/** O legado gravava os textos das empresas em maiúsculas (`normalizeTextFields`). */
const upper = (value: unknown) => (typeof value === 'string' ? value.trim().toUpperCase() : value);

const BRANCH_TYPES = ['Matriz', 'Filial', 'Indefinido'].map(id => ({ id, text: id }));
const PAYMENT_METHODS = [{ id: 'NF', text: 'Nota fiscal' }, { id: 'BOLETO', text: 'Boleto' }, { id: 'TRANSFERENCIA', text: 'Transferência' }];

export const BILLING_STATUS = {
  ENVIADO: { label: 'Enviado', tone: 'b' },
  AGUARDANDO_APROVACAO: { label: 'Aguardando aprovação', tone: 'a' },
  APROVADO: { label: 'Aprovado', tone: 'g' },
  NF_EMITIDA: { label: 'NF emitida', tone: 'b' },
  PAGO: { label: 'Pago', tone: 'g' },
} as const;

/** Situações do contrato com os textos do legado (`contract.forms.js`). */
export const CONTRACT_STATUS = {
  EA: { label: 'Em Andamento', tone: 'b' },
  A: { label: 'Aguardando', tone: 'b' },
  DI: { label: 'Dispensa (Insatisfação)', tone: 'r' },
  DC: { label: 'Dispensa (Cadeira)', tone: 'r' },
  E: { label: 'Efetivação', tone: 'g' },
  PI: { label: 'Pedido (Insatisfação)', tone: 'a' },
  PIC: { label: 'Pedido (Insatisfação - Cadeira)', tone: 'a' },
  TC: { label: 'Término de Contrato', tone: 'r' },
} as const;

/** As cores das células de status do legado (`cellStyle`): bg-purple, bg-info, bg-pink, bg-mint, bg-warning e bg-danger. */
const CONTRACT_STATUS_COLORS: Record<string, string> = { EA: '#ab47bc', A: '#03a9f4', DI: '#f06292', DC: '#f06292', E: '#26a69a', PI: '#ffb300', PIC: '#ffb300', TC: '#f44336' };
const CONTRACT_STATUS_OPTIONS = Object.entries(CONTRACT_STATUS).map(([id, { label }]) => ({ id, text: label, color: CONTRACT_STATUS_COLORS[id] }));
const CONTRACT_DEPARTMENTS = ['Administrativo', 'Comercial', 'Hotelaria - Turismo e Hospitalidade', 'Operacional'].map(id => ({ id, text: id }));

/** Coluna "Tempo" do legado: meses e dias do início até o término (ou hoje, se o término ainda não chegou). */
export function contractTime(startedAt: unknown, endedAt: unknown, today = new Date()): string {
  const parse = (value: unknown) => { const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? '')); return match ? new Date(+match[1], +match[2] - 1, +match[3]) : null; };
  const start = parse(startedAt);
  if (!start) return '';
  const now = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const ended = parse(endedAt);
  const end = ended && ended <= now ? ended : now;
  let months = (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth();
  if (end.getDate() < start.getDate()) months--;
  if (months < 0) return '';
  const shifted = new Date(start.getFullYear(), start.getMonth() + months, start.getDate());
  const days = Math.round((end.getTime() - shifted.getTime()) / 86_400_000);
  const monthText = months ? `${months} ${months > 1 ? 'meses' : 'mês'}` : '';
  const dayText = days > 0 ? `${days} ${days > 1 ? 'dias' : 'dia'}` : '';
  return [monthText, dayText].filter(Boolean).join(' e ');
}

const CONTRACT_COLUMNS: CrudColumn[] = [
  { key: 'apprentice', label: 'Aprendiz', minWidth: 260, get: row => row['apprentice']?.name ?? `#${row['apprentice_id']}` },
  { key: 'partner', label: 'Empresa', minWidth: 240, get: row => row['partner']?.name ?? `#${row['partner_id']}` },
  { key: 'status', label: 'Situação', kind: 'tone', map: CONTRACT_STATUS, width: '190px', align: 'center', sort: 'status' },
  { key: 'department', label: 'Departamento', width: '150px' },
  { key: 'started_at', label: 'Início', kind: 'date', width: '120px', sort: 'started_at' },
  { key: 'ended_at', label: 'Término', kind: 'date', width: '120px', sort: 'ended_at' },
];

const PARTNER_CONTRACTS: CrudConfig = {
  resource: 'contracts', module: 'contracts', tableKey: 'admin-partner-contracts-v1', singular: 'contrato', plural: 'Contratos',
  status: false, readOnly: true, params: { partner_id: ':id' }, columns: CONTRACT_COLUMNS, fields: [],
  rowActions: [{ label: 'Abrir', icon: 'open', route: row => ['/contratos', row['id']] }],
};

export const PARTNERS: CrudConfig = {
  resource: 'partners', module: 'partners', tableKey: 'admin-partners-v1', singular: 'empresa', plural: 'Empresas', feminine: true,
  columns: [
    { key: 'name', label: 'Empresa', sort: 'name', minWidth: 300, inline: true },
    { key: 'corporate_name', label: 'Razão social / fantasia', sort: 'corporate_name', minWidth: 220, inline: true },
    { key: 'cnpj', label: 'CNPJ', width: '170px', inline: true },
    { key: 'branch_type', label: 'Unidade', width: '130px', inline: 'select', options: BRANCH_TYPES },
    { key: 'address_city', label: 'Cidade', width: '190px', get: row => row['address_city'] ? `${row['address_city']}${row['address_state'] ? ' / ' + row['address_state'] : ''}` : '—' },
    date('created_at', 'Criada em'),
  ],
  fields: [
    { key: 'cnpj', label: 'CNPJ', maxlength: 18, nullable: true, span: 1, mask: 'cnpj', hint: 'Ao completar, os dados da Receita preenchem o formulário.',
      fill: { label: 'Consultando o CNPJ na Receita', path: value => { const digits = value.replace(/\D/g, ''); return digits.length === 14 ? `partners/cnpj/${digits}` : null; } } },
    { key: 'name', label: 'Nome', required: true, write: upper },
    { key: 'corporate_name', label: 'Razão social / nome fantasia', nullable: true, write: upper },
    { key: 'cpf', label: 'CPF (pessoa física)', maxlength: 14, nullable: true, span: 1, mask: 'cpf' },
    { key: 'branch_type', label: 'Tipo', type: 'select', options: BRANCH_TYPES, span: 1 },
    { key: 'uuid', label: 'Código da empresa', type: 'number', min: 0, span: 1 },
    ...ADDRESS_FIELDS,
    { key: 'billing_quota_value', label: 'Valor da cota (R$)', type: 'number', min: 0, span: 1 },
    { key: 'billing_due_day', label: 'Dia do vencimento', type: 'number', min: 1, max: 31, span: 1 },
    { key: 'billing_payment_method', label: 'Forma de pagamento', type: 'select', options: PAYMENT_METHODS, span: 1 },
    { key: 'billing_notify_days', label: 'Avisar quantos dias antes', type: 'number', min: 0, span: 1 },
    { key: 'billing_notify', label: 'Avisar vencimento por e-mail', type: 'switch', default: false },
    { key: 'automatic_matrix', label: 'Vincular à matriz automaticamente', type: 'switch', default: false },
    { key: 'notes', label: 'Observações', type: 'textarea', nullable: true },
    switchOn(),
  ],
  filters: [
    { param: 'branch_type', label: 'Tipo', options: BRANCH_TYPES },
    { param: 'state', label: 'UF', options: UF_OPTIONS },
  ],
  rowActions: [{ label: 'Abrir', icon: 'open', route: row => ['/empresas', row['id']] }],
  importer: { path: 'partners/import', label: 'Importar planilha', hint: 'Planilha .xlsx no padrão de importação de empresas (coluna P = ESTADO). Empresas com o mesmo CNPJ são atualizadas; use “Simular” para ver o resultado antes de gravar.' },
  asideSize: 'w50',
};

export const CONTACT_FIELDS: CrudField[] = [
  { key: 'name', label: 'Nome', required: true, maxlength: 200 },
  { key: 'kinship', label: 'Cargo / parentesco', maxlength: 60, nullable: true, span: 1 },
  { key: 'department_name', label: 'Departamento', maxlength: 100, nullable: true, span: 1 },
  { key: 'email', label: 'E-mail', type: 'email', maxlength: 255, nullable: true },
  { key: 'phone', label: 'Telefone', maxlength: 15, nullable: true, span: 1, mask: 'phone' },
  { key: 'cell_phone', label: 'Celular', maxlength: 15, nullable: true, span: 1, mask: 'phone' },
];

export const CONTACT_COLUMNS: CrudColumn[] = [
  { key: 'name', label: 'Contato', minWidth: 240 },
  { key: 'kinship', label: 'Cargo', width: '150px' },
  { key: 'email', label: 'E-mail', minWidth: 220 },
  { key: 'cell_phone', label: 'Celular', width: '140px' },
];

const PARTNER_CONTACTS: CrudConfig = {
  resource: 'partners/:id/contacts', module: 'partners', tableKey: 'admin-partner-contacts-v1', singular: 'contato', plural: 'Contatos',
  columns: [...CONTACT_COLUMNS, { key: 'mailing', label: 'Mala direta', kind: 'bool', width: '110px', align: 'center' }],
  fields: [...CONTACT_FIELDS, { key: 'mailing', label: 'Recebe a mala direta', type: 'switch', default: true }, switchOn()],
  hardDelete: true,
};

const PARTNER_BILLING: CrudConfig = {
  resource: 'partners/:id/billing', module: 'partners', tableKey: 'admin-partner-billing-v1', singular: 'cobrança', plural: 'Cobranças', feminine: true, status: false, hardDelete: true,
  columns: [
    { key: 'title', label: 'Cobrança', minWidth: 240 },
    { key: 'due_at', label: 'Vencimento', kind: 'date', width: '130px' },
    { key: 'total_value', label: 'Valor', kind: 'money', width: '130px', align: 'right' },
    { key: 'payment_method', label: 'Pagamento', width: '130px' },
    { key: 'status', label: 'Situação', kind: 'tone', map: BILLING_STATUS, width: '190px', align: 'center' },
  ],
  fields: [
    { key: 'title', label: 'Título', required: true },
    { key: 'po_number', label: 'Nº do pedido (PO)', nullable: true, span: 1 },
    { key: 'status', label: 'Situação', type: 'select', required: true, default: 'ENVIADO', options: Object.entries(BILLING_STATUS).map(([id, { label }]) => ({ id, text: label })), span: 1 },
    { key: 'sent_at', label: 'Enviada em', type: 'date', span: 1 },
    { key: 'due_at', label: 'Vencimento', type: 'date', span: 1 },
    { key: 'quota_value', label: 'Valor da cota (R$)', type: 'number', min: 0, span: 1 },
    { key: 'total_value', label: 'Valor total (R$)', type: 'number', min: 0, span: 1 },
    { key: 'payment_method', label: 'Forma de pagamento', type: 'select', options: PAYMENT_METHODS },
    { key: 'demonstrative_uri', label: 'Link do demonstrativo', type: 'url', nullable: true },
    { key: 'nf_uri', label: 'Link da nota fiscal', type: 'url', nullable: true },
    { key: 'notify_due', label: 'Avisar vencimento por e-mail', type: 'switch', default: false },
    { key: 'notify_days_before', label: 'Avisar quantos dias antes', type: 'number', min: 0, span: 1 },
    { key: 'notes', label: 'Observações', type: 'textarea', nullable: true },
  ],
};

const PARTNER_OCCURRENCES: CrudConfig = {
  resource: 'partners/:id/occurrences', module: 'partners', tableKey: 'admin-partner-occurrences-v1', singular: 'ocorrência', plural: 'Ocorrências', feminine: true, hardDelete: true,
  columns: [
    { key: 'title', label: 'Ocorrência', minWidth: 260 },
    { key: 'date', label: 'Data', kind: 'date', width: '120px' },
    { key: 'visible_to_partner', label: 'A empresa vê', kind: 'bool', width: '130px', align: 'center' },
    { key: 'created_by', label: 'Registrada por', width: '170px' },
  ],
  fields: [
    { key: 'title', label: 'Título', required: true },
    { key: 'description', label: 'Descrição', type: 'textarea', required: true },
    { key: 'date', label: 'Data', type: 'date', span: 1 },
    { key: 'visible_to_partner', label: 'A empresa vê a ocorrência', type: 'switch', default: false },
    switchOn(),
  ],
  asideSize: 'w50',
};


export const PARTNER_DETAIL: DetailConfig = {
  resource: 'partners',
  module: 'partners',
  title: row => row['name'],
  subtitle: row => [row['corporate_name'], row['cnpj']].filter(Boolean).join(' · '),
  back: { label: 'Voltar para empresas', route: '/empresas' },
  edit: PARTNERS,
  summary: [
    { label: 'Unidade', value: row => row['branch_type'] },
    { label: 'CNPJ raiz', value: row => { const digits = String(row['cnpj'] ?? '').replace(/\D/g, ''); return digits.length >= 8 ? `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}` : null; } },
    { label: 'Cidade', value: row => row['address_city'] ? `${row['address_city']} / ${row['address_state'] ?? ''}` : null },
    { label: 'Endereço', value: row => [row['address'], row['address_number']].filter(Boolean).join(', ') },
    { label: 'Valor da cota', value: row => row['billing_quota_value'], kind: 'money' },
    { label: 'Vencimento', value: row => row['billing_due_day'] ? `dia ${row['billing_due_day']}` : null },
    { label: 'Pagamento', value: row => row['billing_payment_method'] },
    { label: 'Situação', value: row => row['deleted_at'] ? 'deleted' : row['activated'] ? 'active' : 'inactive', kind: 'tone', map: { active: { label: 'Ativa', tone: 'g' }, inactive: { label: 'Inativa', tone: 'n' }, deleted: { label: 'Excluída', tone: 'r' } } },
  ],
  tabs: [
    { key: 'contacts', label: 'Contatos', crud: PARTNER_CONTACTS },
    { key: 'branches', label: 'Matriz e filiais', component: () => import('../../partners/components/partner-branches/partner-branches.component').then(m => m.PartnerBranchesComponent) },
    { key: 'billing', label: 'Cobranças', crud: PARTNER_BILLING },
    { key: 'occurrences', label: 'Ocorrências', crud: PARTNER_OCCURRENCES },
    { key: 'contracts', label: 'Contratos', module: 'contracts', crud: PARTNER_CONTRACTS },
    { key: 'documents', label: 'Documentos', module: 'documents', crud: PARTNER_DOCUMENTS },
  ],
};

export const SCHOOL_CONTACTS: CrudConfig = {
  resource: 'schools/:id/contacts', module: 'schools', tableKey: 'admin-school-contacts-v1', singular: 'contato', plural: 'Contatos',
  columns: CONTACT_COLUMNS,
  fields: [...CONTACT_FIELDS, switchOn()],
  hardDelete: true,
};

export const CONTRACTS: CrudConfig = {
  resource: 'contracts', module: 'contracts', tableKey: 'admin-contracts-v1', singular: 'contrato', plural: 'Contratos',
  columns: [
    { key: 'apprentice', label: 'Aprendiz', minWidth: 250, sort: 'name', get: row => row['apprentice']?.name ?? `#${row['apprentice_id']}`, detail: row => row['apprentice']?.cpf ?? '___.___.___-__', avatar: row => row['apprentice']?.photo_url },
    { key: 'partner', label: 'Empresa', minWidth: 260, sort: 'partner', get: row => row['partner']?.name ?? `#${row['partner_id']}`,
      detail: row => [row['partner']?.corporate_name ? `Nome Fantasia: ${row['partner'].corporate_name}` : '', `cod.: ${row['partner']?.uuid ?? ''} | cnpj: ${row['partner']?.cnpj ?? ''}`, row['partner']?.address ?? ''].filter(Boolean).join(' · ') },
    { key: 'department', label: 'Departamento', width: '190px', inline: 'select', options: CONTRACT_DEPARTMENTS },
    { key: 'classes', label: 'Turma(s)', kind: 'list', minWidth: 160 },
    { key: 'time', label: 'Tempo', width: '150px', get: row => contractTime(row['started_at'], row['ended_at']) || '—' },
    { key: 'started_at', label: 'Início', kind: 'date', width: '125px', sort: 'started_at', inline: 'date' },
    { key: 'ended_at', label: 'Término', kind: 'date', width: '125px', sort: 'ended_at', inline: 'date' },
    { key: 'status', label: 'Status', kind: 'tone', map: CONTRACT_STATUS, width: '200px', align: 'center', sort: 'status', inline: 'status', options: CONTRACT_STATUS_OPTIONS },
    { key: 'payroll', label: 'Folha?', kind: 'bool', width: '90px', align: 'center', inline: 'switch' },
  ],
  form: () => import('../../contracts/components/contract-form/contract-form.component').then(m => m.ContractFormComponent),
  status: false,
  exportable: false,
  rowName: row => row['partner']?.name ?? 'contrato',
  rowActions: [{ label: 'Férias/Suspensão e crachás', icon: 'badge', size: 'w60', title: row => `${row['apprentice']?.name ?? 'Contrato'} · ${row['partner']?.name ?? ''}`,
    component: () => import('../../contracts/components/contract-vacations/contract-vacations.component').then(m => m.ContractVacationsComponent) }],
  asideSize: 'w60',
  fields: [
    { key: 'apprentice_id', label: 'Aprendiz', type: 'select', required: true, lookup: true, onlyCreate: true, source: { resource: 'apprentices', textOf: row => `${row['name']}${row['ra'] ? ' · ' + row['ra'] : ''}` } },
    { key: 'partner_id', label: 'Empresa', type: 'select', required: true, lookup: true, source: { resource: 'partners' } },
    { key: 'status', label: 'Status', type: 'select', options: CONTRACT_STATUS_OPTIONS },
    { key: 'department', label: 'Departamento', type: 'select', nullable: true, options: CONTRACT_DEPARTMENTS },
    { key: 'started_at', label: 'Data Início', type: 'date', required: true, span: 1 },
    { key: 'ended_at', label: 'Data Término', type: 'date', span: 1 },
    { key: 'payroll', label: 'Folha Asam?', type: 'switch', default: true },
    { key: 'note', label: 'Observações', type: 'textarea', nullable: true },
  ],
};

export const VACATION_TYPES = [{ id: 'vacation', text: 'Férias' }, { id: 'lay-off', text: 'Suspensão de Contrato' }];

/** "Lista de Férias/Suspensão Contratos" do legado: empresa e turma do contrato, e o resto editável na célula. */
export const CONTRACT_VACATIONS: CrudConfig = {
  resource: 'contracts/:id/vacations', module: 'contracts', tableKey: 'admin-contract-vacations-v1', singular: 'férias/suspensão', plural: 'Férias e suspensões', feminine: true,
  status: false, hardDelete: true, noEdit: true, exportable: false,
  noDataText: 'Nenhuma férias ou suspensão neste contrato.',
  rowName: row => VACATION_TYPES.find(item => item.id === row['type'])?.text ?? 'Registro',
  columns: [
    { key: 'partner', label: 'Empresa', minWidth: 180 },
    { key: 'class', label: 'Turma', minWidth: 150 },
    { key: 'started_at', label: 'Início', kind: 'date', width: '130px', inline: 'date' },
    { key: 'ended_at', label: 'Término', kind: 'date', width: '130px', inline: 'date' },
    { key: 'type', label: 'Tipo', width: '190px', inline: 'select', options: VACATION_TYPES },
    { key: 'note', label: 'Obs.:', minWidth: 200, inline: 'textarea' },
  ],
  fields: [
    { key: 'started_at', label: 'Data Início', type: 'date', required: true, span: 1 },
    { key: 'ended_at', label: 'Data Término', type: 'date', required: true, span: 1 },
    { key: 'type', label: 'Tipo', type: 'select', required: true, default: 'vacation', options: VACATION_TYPES },
    { key: 'note', label: 'Observações', type: 'textarea', plain: true, nullable: true },
  ],
};

export const CONTRACT_DETAIL: DetailConfig = {
  resource: 'contracts',
  module: 'contracts',
  title: row => row['apprentice']?.name ?? `Contrato #${row['id']}`,
  subtitle: row => row['partner']?.name ?? '',
  back: { label: 'Voltar para contratos', route: '/contratos' },
  edit: CONTRACTS,
  summary: [
    { label: 'Situação', value: row => row['status'], kind: 'tone', map: CONTRACT_STATUS },
    { label: 'Início', value: row => row['started_at'], kind: 'date' },
    { label: 'Término', value: row => row['ended_at'], kind: 'date' },
    { label: 'Departamento', value: row => row['department'] },
    { label: 'Folha ASAM', value: row => row['payroll'], kind: 'bool' },
  ],
  tabs: [{ key: 'vacations', label: 'Férias e suspensões', crud: CONTRACT_VACATIONS }],
};

export const ADMISSION_PROCESSES: CrudConfig = {
  resource: 'admission-processes', module: 'admission-processes', tableKey: 'admin-admission-processes-v1', singular: 'processo de admissão', plural: 'Processos de admissão',
  columns: [
    { key: 'name', label: 'Processo', sort: 'name', minWidth: 240, inline: true },
    { key: 'description', label: 'Descrição', minWidth: 260, get: row => String(row['description'] ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim() || '—' },
    { key: 'steps', label: 'Etapas', kind: 'list', minWidth: 280 },
    date('created_at', 'Criado em'),
  ],
  fields: [
    { key: 'name', label: 'Nome', required: true },
    { key: 'description', label: 'Descrição', type: 'textarea', nullable: true },
    switchOn(),
  ],
  toggleActive: true,
  form: () => import('../../admission/components/admission-process-form/admission-process-form.component').then(m => m.AdmissionProcessFormComponent),
  asideSize: 'w50',
  rowActions: [{ label: 'Etapas', icon: 'open', route: row => ['/processos-de-admissao', row['id']] }],
};

export const ADMISSION_PROCESS_DETAIL: DetailConfig = {
  resource: 'admission-processes',
  module: 'admission-processes',
  title: row => row['name'],
  subtitle: row => String(row['description'] ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim() || 'Etapas que o candidato percorre na admissão',
  back: { label: 'Voltar para processos de admissão', route: '/processos-de-admissao' },
  edit: ADMISSION_PROCESSES,
  summary: [
    { label: 'Etapas', value: row => (row['steps'] ?? []).length },
    { label: 'Situação', value: row => (row['activated'] ? 'Ativo' : 'Inativo') },
    { label: 'Criado em', value: row => row['created_at'], kind: 'date' },
  ],
  tabs: [{ key: 'steps', label: 'Etapas', component: () => import('../../admission/components/admission-steps/admission-steps.component').then(m => m.AdmissionStepsComponent) }],
};

export const SCHOOL_DETAIL: DetailConfig = {
  resource: 'schools',
  module: 'schools',
  title: row => row['name'],
  subtitle: row => [row['address'], row['address_number'], row['address_district']].filter(Boolean).join(', '),
  back: { label: 'Voltar para escolas', route: '/escolas' },
  edit: SCHOOLS,
  summary: [
    { label: 'Cidade', value: row => row['address_city'] ? `${row['address_city']} / ${row['address_state'] ?? ''}` : null },
    { label: 'CEP', value: row => row['zip'] },
    { label: 'Telefone', value: row => row['phone'] },
    { label: 'Telefone 2', value: row => row['phone2'] },
    { label: 'Observações', value: row => row['notes'] },
  ],
  tabs: [{ key: 'contacts', label: 'Contatos', crud: SCHOOL_CONTACTS }],
};

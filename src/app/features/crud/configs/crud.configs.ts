import { CrudColumn, CrudConfig, CrudField, CrudOption } from '@shared/crud/models/crud.models';
import { previewCertificate } from '@shared/crud/utils/certificate-preview';

export const UF_OPTIONS: CrudOption[] = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'].map(uf => ({ id: uf, text: uf }));

/**
 * Endereço com CEP (ViaCEP preenche rua, bairro, UF e cidade, como o `system.cep` do legado) e cidade escolhida da lista da UF
 * (`states/:uf/cities`, a mesma tabela que o legado usava). A cidade é gravada pelo nome, em maiúsculas.
 */
export const ADDRESS_FIELDS: CrudField[] = [
  { key: 'zip', label: 'CEP', maxlength: 9, nullable: true, span: 1, mask: 'cep', hint: 'Ao completar o CEP o endereço é preenchido.', cep: { address: 'address', district: 'address_district', city: 'address_city', state: 'address_state', complement: 'address_complement', focus: 'address_number' } },
  { key: 'address_state', label: 'UF', type: 'select', options: UF_OPTIONS, nullable: true, span: 1 },
  { key: 'address', label: 'Endereço', maxlength: 100, nullable: true },
  { key: 'address_number', label: 'Número', maxlength: 20, nullable: true, span: 1 },
  { key: 'address_complement', label: 'Complemento', maxlength: 200, nullable: true, span: 1 },
  { key: 'address_district', label: 'Bairro / distrito', maxlength: 100, nullable: true, span: 1 },
  { key: 'address_city', label: 'Cidade', type: 'select', nullable: true, span: 1, dependsOn: 'address_state', source: { resource: 'states/:address_state/cities', value: 'name', text: 'name' } },
];

/** Nome de escola como o legado gravava: maiúsculas, sem acento e sem "Prof./Dr." soltos no começo ou no fim. */
export function schoolName(value: unknown): string {
  const title = String.raw`(?:prof(?:\.?\s*(?:a|o)|essor(?:a)?|essora?)?|dr(?:\.?\s*[ao])?)`;
  return String(value ?? '').replace(/[ªº]/g, mark => (mark === 'ª' ? 'A' : 'O')).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(new RegExp(`^\\s*${title}\\.?\\s+`, 'i'), '')
    .replace(new RegExp(`^(EE)\\s+${title}(?=\\s+)`, 'i'), '$1 ')
    .replace(new RegExp(String.raw`\s*,\s*${title}\.?\s*$`, 'i'), '')
    .replace(new RegExp(String.raw`\s+${title}\.?\s*$`, 'i'), '')
    .replace(/\s+/g, ' ').trim().toUpperCase();
}

const created: CrudColumn = { key: 'created_at', label: 'Criado em', kind: 'date', sort: 'created_at', width: '130px' };
const active: CrudField = { key: 'activated', label: 'Ativo', type: 'switch', default: true };
const name = (label = 'Nome', maxlength = 100): CrudField => ({ key: 'name', label, required: true, maxlength });

export const COURSES: CrudConfig = {
  resource: 'courses', module: 'courses', tableKey: 'admin-courses-v2', singular: 'curso', plural: 'Cursos',
  form: () => import('../../courses/components/course-form/course-form.component').then(m => m.CourseFormComponent),
  asideSize: 'w40',
  tools: [{ label: 'Certificados', route: '/academico/certificados' }],
  columns: [
    { key: 'name', label: 'Curso', sort: 'name', minWidth: 280, inline: true },
    { key: 'modality', label: 'Modalidade', get: row => row['modality']?.name ?? '—', width: '150px' },
    { key: 'duration', label: 'Duração em horas', kind: 'number', width: '150px', align: 'center', sort: 'duration', inline: true },
    created,
  ],
  rowActions: [
    { label: 'Atividades socioeducativas', icon: 'book', size: 'w60', title: row => `Atividades Socioeducativas | ${row['name']}`,
      component: () => import('../../courses/components/course-subjects/course-subjects.component').then(m => m.CourseSubjectsComponent) },
    { label: 'Cadastrar Atividade Socioeducativa', icon: 'plus', size: 'w50', title: row => `Cadastrar Atividade Socioeducativa | ${row['name']}`,
      component: () => import('../../courses/components/course-new-subject/course-new-subject.component').then(m => m.CourseNewSubjectComponent) },
  ],
  fields: [
    name('Nome', 255),
    { key: 'modality_id', label: 'Modalidade', type: 'select', required: true, source: { resource: 'modalities', params: { active: 1 } }, span: 1 },
    { key: 'certificate_id', label: 'Certificado', type: 'select', source: { resource: 'certificates', params: { active: 1 } }, span: 1 },
    { key: 'evolves_to_id', label: 'Evolui para o curso', type: 'select', source: { resource: 'courses', params: { active: 1 } } },
    { key: 'duration', label: 'Carga horária (h)', type: 'number', min: 0, span: 1 },
    { key: 'duration_theoretical', label: 'Carga teórica (h)', type: 'number', min: 0, span: 1 },
    { key: 'duration_practical', label: 'Carga prática (h)', type: 'number', min: 0, span: 1 },
    active,
  ],
  filters: [{ param: 'modality_id', label: 'Modalidade', source: { resource: 'modalities' } }],
  toggleActive: true,
};

export const CLASS_GROUPS: CrudConfig = {
  resource: 'class-groups', module: 'class-groups', tableKey: 'admin-class-groups-v2', singular: 'grupo', plural: 'Grupo de turmas',
  form: () => import('../../class-groups/components/class-group-form/class-group-form.component').then(m => m.ClassGroupFormComponent),
  asideSize: 'w50',
  columns: [
    { key: 'name', label: 'Grupo', sort: 'name', minWidth: 260, inline: true },
    { key: 'identifier', label: 'Identificador', width: '170px', sort: 'identifier' },
    { key: 'course_name', label: 'Curso', minWidth: 220 },
    { key: 'status', label: 'Situação', catalog: 'class-status', width: '140px', align: 'center' },
    created,
  ],
  fields: [name('Nome', 100)],
  filters: [{ param: 'status', label: 'Situação', catalog: 'class-status' }],
  rowActions: [
    { label: 'Ver Turmas', icon: 'book', size: 'w60', title: row => `Grupo: ${row['name']} - Lista de Turmas`,
      component: () => import('../../class-groups/components/class-group-classes/class-group-classes.component').then(m => m.ClassGroupClassesComponent) },
  ],
  deleteNote: 'Grupo com turmas não pode ser excluído: exclua as turmas ou mude-as de grupo antes.',
  toggleActive: true,
};

export const CERTIFICATES: CrudConfig = {
  resource: 'certificates', module: 'courses', tableKey: 'admin-certificates-v2', singular: 'certificado', plural: 'Certificados',
  form: () => import('../../courses/components/certificate-form/certificate-form.component').then(m => m.CertificateFormComponent),
  columns: [
    { key: 'image_url', label: 'Template', width: '150px', kind: 'image', align: 'center' },
    { key: 'name', label: 'Certificado', sort: 'name', minWidth: 220, inline: true },
    { key: 'position', label: 'Alinhamento', width: '150px', inline: 'select', options: [{ id: 'left', text: 'Esquerda' }, { id: 'center', text: 'Centralizado' }, { id: 'right', text: 'Direita' }] },
    { key: 'template', label: 'Texto', minWidth: 280 },
    created,
  ],
  fields: [
    name('Certificado', 50),
    { key: 'position', label: 'Alinhamento', type: 'select', options: [{ id: 'left', text: 'Esquerda' }, { id: 'center', text: 'Centralizado' }, { id: 'right', text: 'Direita' }], span: 1 },
    { key: 'template', label: 'Texto', type: 'textarea', plain: true, required: true },
    active,
  ],
  rowActions: [
    { label: 'Visualizar', icon: 'eye', done: 'Modelo aberto em outra aba.', run: row => previewCertificate(row) },
  ],
  deleteNote: 'Atenção! Esta opção deleta o template de todos os cursos que utilizam o mesmo.',
  toggleActive: true,
  asideSize: 'w50',
};

export const SCHOOLS: CrudConfig = {
  resource: 'schools', module: 'schools', tableKey: 'admin-schools-v1', singular: 'escola', plural: 'Escolas', feminine: true,
  columns: [
    { key: 'name', label: 'Escola', sort: 'name', minWidth: 300, inline: true },
    { key: 'address_city', label: 'Cidade', get: row => row['address_city'] ? `${row['address_city']}${row['address_state'] ? ' / ' + row['address_state'] : ''}` : '—', width: '190px' },
    { key: 'phone', label: 'Telefone', width: '150px', inline: true },
    created,
  ],
  fields: [
    { ...name('Nome', 100), hint: 'Gravado em maiúsculas, sem acento e sem “Prof.”/“Dr.”.', write: schoolName,
      suggest: { resource: 'schools', title: 'Escolas parecidas já cadastradas', term: schoolName, textOf: row => row['name'], subOf: row => [row['address_city'], row['address_state']].filter(Boolean).join(' - ').toUpperCase() } },
    { key: 'phone', label: 'Telefone', maxlength: 15, nullable: true, span: 1, mask: 'phone' },
    { key: 'phone2', label: 'Telefone 2', maxlength: 15, nullable: true, span: 1, mask: 'phone' },
    ...ADDRESS_FIELDS,
    { key: 'notes', label: 'Observações', type: 'textarea', nullable: true },
    active,
  ],
  filters: [{ param: 'state', label: 'UF', options: UF_OPTIONS }],
  rowActions: [{ label: 'Abrir', icon: 'open', route: row => ['/escolas', row['id']] }],
  toggleActive: true,
  asideSize: 'w50',
};

export const DOCUMENT_CATEGORIES: CrudConfig = {
  resource: 'document-categories', module: 'documents', tableKey: 'admin-document-categories-v1', singular: 'categoria de documento', plural: 'Categorias de documentos', feminine: true,
  columns: [
    { key: 'name', label: 'Categoria', sort: 'name', minWidth: 260 },
    { key: 'visible_to_apprentice', label: 'Aprendiz vê', kind: 'bool', width: '130px', align: 'center' },
    { key: 'visible_to_partner', label: 'Empresa vê', kind: 'bool', width: '130px', align: 'center' },
  ],
  fields: [
    name('Nome', 100),
    { key: 'visible_to_apprentice', label: 'O aprendiz vê os documentos', type: 'switch', default: false },
    { key: 'visible_to_partner', label: 'A empresa vê os documentos', type: 'switch', default: false },
    active,
  ],
  toggleActive: true,
};


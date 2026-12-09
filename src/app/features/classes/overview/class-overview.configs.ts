import { ABSENCES } from '../../crud/classes.configs';
import { CrudBarPart, CrudColumn, CrudConfig, CrudOption, CrudRow } from '../../crud/crud.models';
import { OCCURRENCES } from '../../crud/documents.configs';

/**
 * Tabelas do overview da turma (Classes/Views/overview.php), definidas localmente; as abas acrescentam ações de linha.
 */

type Row = Record<string, any>;

const GENDERS: NonNullable<CrudColumn['map']> = { F: { label: 'Feminino', tone: 'n' }, M: { label: 'Masculino', tone: 'n' }, O: { label: 'LGBTQIA+', tone: 'n' } };

const date = (value: unknown) => (value ? String(value).slice(0, 10).split('-').reverse().join('/') : '__/__/____');
const pct = (value: unknown) => `${Number(value ?? 0).toFixed(2)}%`;

/** Frequência do matriculado como a barra do legado: presença, faltas e o que ainda não ocorreu. */
export function subscriberFrequency(row: Row): string {
  const attendance = row['attendance'];
  if (!attendance || !attendance.total_sheets) return 'Sem listas de presença';
  const attended = Number(attendance.average_attended ?? 0);
  const absent = Number(attendance.average_absent ?? 0);
  return `Presença ${pct(attended)} · Faltas ${pct(absent)} · Não ocorrido ${pct(Math.max(0, 100 - attended - absent))}`;
}

/** "Contrato / desligamento": empresa do contrato mais novo desta turma. */
export function subscriberContract(row: Row): string {
  const contract = (row['contracts'] as Row[] | undefined)?.[0];
  if (!contract) return 'Sem contrato';
  return contract['partner'] || 'Empresa não informada';
}

/** Barra do legado sob o nome: aulas com presença (verde) e com falta (vermelho); o fundo cinza é o que ainda falta acontecer. */
export function subscriberBar(row: Row): CrudBarPart[] {
  const attendance = row['attendance'];
  const attended = Number(attendance?.average_attended ?? 0);
  const absent = Number(attendance?.average_absent ?? 0);
  return [
    { value: attended, tone: 'g', label: 'Presença' },
    { value: absent, tone: 'r', label: 'Faltas' },
  ];
}

/** Período e status do contrato mais novo, e quantos contratos há nesta turma. */
export function subscriberContractDetail(row: Row, statusText: (code: unknown) => string = code => String(code ?? '...')): string {
  const contracts = (row['contracts'] as Row[] | undefined) ?? [];
  const contract = contracts[0];
  if (!contract) return '';
  const more = contracts.length > 1 ? ` · ${contracts.length} contratos` : '';
  return `Período: ${date(contract['started_at'])} até ${date(contract['ended_at'])} · ${statusText(contract['status'])}${more}`;
}

/** "Atividade Socioeducativa | Tema" do legado (`lessonFormatter`); evento mostra o nome dele. */
export const sheetName = (row: CrudRow) => `${row['subject_name'] ?? ''} | ${row['kind'] === 'avulsa' ? row['title'] ?? 'Evento' : row['lesson_name'] ?? row['title'] ?? '—'}`;

/** Matriculados (`tb-subscribers`). % dos temas, horário (ambientação) e carga (turma de empresa) são selos no nome, como no legado. */
export const OVERVIEW_SUBSCRIBERS: CrudConfig = {
  appearance: 'soft',
  resource: 'classes/:id/subscribers', module: 'classes', tableKey: 'admin-overview-subscribers-v1', singular: 'aprendiz', plural: 'Matriculados',
  idKey: 'apprentice.id', status: false, hardDelete: true, noEdit: true, exportable: true, createLabel: 'Matricular Aprendiz',
  noDataText: 'Nenhum aprendiz matriculado nesta turma.',
  columns: [
    { key: 'name', label: 'Aprendiz', minWidth: 360, get: row => row['apprentice']?.name, avatar: row => row['apprentice']?.photo_url, detail: row => String(row['apprentice']?.cpf ?? '___.___.___-__'), bar: subscriberBar },
    { key: 'gender', label: 'Sexo', kind: 'tone', map: GENDERS, width: '110px', align: 'center', get: row => row['apprentice']?.gender },
    { key: 'classes', label: 'Turma(s)', minWidth: 180, get: row => ((row['classes'] as Row[] | undefined) ?? []).map(item => item['name']).join(', ') || '-' },
    { key: 'contract', label: 'Contrato / desligamento', minWidth: 260, get: subscriberContract, detail: subscriberContractDetail },
    { key: 'email', label: 'Email', minWidth: 200, get: row => row['apprentice']?.email },
    { key: 'status', label: 'Status', width: '150px', align: 'center', inline: 'status', catalog: 'class-subscriber-status' },
  ],
  fields: [{ key: 'apprentice_ids', label: 'Aprendiz', type: 'select', required: true, lookup: true, onlyCreate: true, write: value => [value], source: { resource: 'apprentices', textOf: row => `${row['name']}${row['cpf'] ? ' · ' + row['cpf'] : ''}` } }],
  rowName: row => String(row['apprentice']?.name ?? ''),
  deleteNote: 'O aprendiz sai da turma (recusado se já tiver presença, avaliação ou ocorrência).',
};

/** Listas de Presença (`tb-attendance`), da turma, com a data editável. */
export const OVERVIEW_SHEETS: CrudConfig = {
  appearance: 'soft',
  resource: 'attendance-sheets', module: 'classes', tableKey: 'admin-overview-sheets-v1', singular: 'lista de presença', plural: 'Listas de Presença', feminine: true,
  status: false, hardDelete: true, noCreate: true, noEdit: true, exportable: true, params: { class_id: ':id', direction: 'asc' },
  noDataText: 'Nenhuma lista de presença.',
  columns: [
    { key: 'name', label: 'Atividade Socioeducativa | Tema', minWidth: 320, get: sheetName, detail: row => `${row['kind'] === 'avulsa' ? 'Evento · ' : ''}${row['totals']?.present ?? 0} presente(s) · ${row['totals']?.absent ?? 0} falta(s) · ${row['totals']?.subscribers ?? 0} na lista` },
    { key: 'date', label: 'Data da Encontro', width: '150px', align: 'center', kind: 'date', inline: 'date' },
  ],
  fields: [],
  rowName: row => sheetName(row),
};

/** Avaliações (`tb-exams`): testes de conhecimento aplicados na turma. */
export const OVERVIEW_KNOWLEDGE: CrudConfig = {
  appearance: 'soft',
  resource: 'knowledge-tests/class-applications', module: 'classes', tableKey: 'admin-overview-knowledge-v1', singular: 'avaliação', plural: 'Avaliações', feminine: true,
  idKey: 'uuid', status: false, hardDelete: true, noCreate: true, noEdit: true, exportable: true, params: { class_id: ':id' },
  noDataText: 'Nenhuma avaliação.',
  columns: [
    { key: 'test_name', label: 'Título', minWidth: 240, detail: row => `${row['finished'] ?? 0} de ${row['subscribers'] ?? 0} concluíram` },
    { key: 'subject_name', label: 'Atividade Socioeducativa', minWidth: 220, detail: row => row['lesson_name'] ?? '' },
    { key: 'start_at', label: 'Data Avaliação', width: '150px', align: 'center', kind: 'date', inline: 'date' },
  ],
  fields: [],
  rowName: row => String(row['test_name'] ?? ''),
};

/** Listas de avaliação avulsas (`overview.addExams`). */
export const OVERVIEW_EXAMS: CrudConfig = {
  appearance: 'soft',
  resource: 'exams', module: 'classes', tableKey: 'admin-overview-exams-v1', singular: 'lista de avaliação', plural: 'Listas de avaliação avulsas', feminine: true,
  status: false, hardDelete: true, noCreate: true, noEdit: true, params: { class_id: ':id' },
  noDataText: 'Nenhuma lista de avaliação avulsa.',
  columns: [
    { key: 'name', label: 'Título', minWidth: 240, detail: row => `${row['graded'] ?? 0} de ${row['subscribers'] ?? 0} com nota` },
    { key: 'subject_name', label: 'Atividade Socioeducativa', minWidth: 220 },
    { key: 'performed_at', label: 'Data Avaliação', width: '150px', align: 'center', kind: 'date', inline: 'date' },
    { key: 'grade', label: 'Nota máxima', kind: 'number', width: '120px', align: 'center' },
  ],
  fields: [],
  rowName: row => String(row['name'] ?? ''),
};

/** "Ocorrências" e "Faltas" do menu lateral do overview, só da turma (o filtro `class_id` entra na abertura). */
export const OVERVIEW_OCCURRENCES: CrudConfig = { ...OCCURRENCES, appearance: 'soft', tableKey: 'admin-overview-occurrences-v1' };
export const OVERVIEW_ABSENCES: CrudConfig = { ...ABSENCES, appearance: 'soft', tableKey: 'admin-overview-absences-v1' };

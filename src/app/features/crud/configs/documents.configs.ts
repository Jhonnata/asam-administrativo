import { CrudColumn, CrudConfig, CrudOption } from '../models/crud.models';

const WORKFLOW_STATUS: NonNullable<CrudColumn['map']> = { draft: { label: 'Rascunho', tone: 'n' }, active: { label: 'Ativo', tone: 'g' }, inactive: { label: 'Inativo', tone: 'a' } };
const FORM_STATUS: NonNullable<CrudColumn['map']> = { draft: { label: 'Rascunho', tone: 'n' }, published: { label: 'Publicado', tone: 'g' }, archived: { label: 'Arquivado', tone: 'a' } };
const toOptions = (map: NonNullable<CrudColumn['map']>): CrudOption[] => Object.entries(map).map(([id, { label }]) => ({ id, text: label }));

/** Fluxos de trabalho das turmas: cadastro dos dados básicos e execução manual. */
export const WORKFLOWS: CrudConfig = {
  resource: 'workflows', module: 'workflows', tableKey: 'admin-workflows-v1', singular: 'fluxo de trabalho', plural: 'Fluxos de trabalho',
  status: false,
  columns: [
    { key: 'name', label: 'Fluxo', minWidth: 260, sort: 'name' },
    { key: 'status', label: 'Situação', kind: 'tone', map: WORKFLOW_STATUS, width: '130px' },
    { key: 'nodes', label: 'Etapas', kind: 'number', width: '100px', align: 'center' },
    { key: 'tracked_apprentices', label: 'Aprendizes', kind: 'number', width: '120px', align: 'center' },
    { key: 'updated_at', label: 'Atualizado em', kind: 'datetime', width: '160px' },
  ],
  fields: [
    { key: 'name', label: 'Nome', required: true, maxlength: 120 },
    { key: 'description', label: 'Descrição', type: 'textarea', nullable: true },
    { key: 'status', label: 'Situação', type: 'select', options: toOptions(WORKFLOW_STATUS), default: 'draft' },
  ],
  filters: [{ param: 'status', label: 'Situação', options: toOptions(WORKFLOW_STATUS) }],
  rowActions: [{
    label: 'Executar agora', icon: 'open', action: 'update', done: 'Execução do fluxo solicitada.',
    hide: row => row['status'] !== 'active',
    run: async (row, ctx) => {
      if (!await ctx.confirm('Executar fluxo', `Executar "${row['name']}" agora para os aprendizes acompanhados?`, 'Executar')) return false;
      await ctx.post(`workflows/${row['id']}/run`, {});
      return true;
    },
  }],
  asideSize: 'w40',
};

/** Ocorrências registradas sobre os aprendizes (pendências de presença, atividades etc.). */
export const OCCURRENCES: CrudConfig = {
  resource: 'occurrences', module: 'apprentices', tableKey: 'admin-occurrences-v1', singular: 'ocorrência', plural: 'Ocorrências', feminine: true,
  status: false, hardDelete: true,
  columns: [
    { key: 'created_at', label: 'Registrada em', kind: 'datetime', width: '160px', sort: 'created_at' },
    { key: 'apprentice_name', label: 'Aprendiz', minWidth: 240 },
    { key: 'class_name', label: 'Turma', minWidth: 200 },
    { key: 'subject_name', label: 'Disciplina', width: '170px' },
    { key: 'pendencies', label: 'Pendências', kind: 'list', minWidth: 240, get: row => (row['pendencies'] ?? []).join(', ') },
    { key: 'note', label: 'Observação', minWidth: 240 },
  ],
  fields: [
    { key: 'apprentice_id', label: 'Aprendiz', type: 'select', required: true, lookup: true, onlyCreate: true, source: { resource: 'apprentices', textOf: row => `${row['name']}${row['ra'] ? ' · ' + row['ra'] : ''}` } },
    { key: 'pendencies', label: 'Pendências (uma por linha)', type: 'textarea', plain: true, read: row => (row['pendencies'] ?? []).join('\n'), write: value => String(value ?? '').split('\n').map(line => line.trim()).filter(Boolean) },
    { key: 'note', label: 'Observação', type: 'textarea', nullable: true },
  ],
  filters: [{ param: 'deleted', label: 'Exclusões', options: [{ id: 1, text: 'Somente excluídas' }] }],
  rowName: row => `${row['apprentice_name'] ?? ''}`,
};

/** Formulários & documentos: modelos para o aprendiz preencher; publicar e arquivar. */
export const FORMS: CrudConfig = {
  resource: 'forms', module: 'documents', tableKey: 'admin-forms-v1', singular: 'formulário', plural: 'Formulários',
  status: false, noCreate: true, hardDelete: true,
  columns: [
    { key: 'name', label: 'Formulário', minWidth: 280 },
    { key: 'status', label: 'Situação', kind: 'tone', map: FORM_STATUS, width: '130px' },
    { key: 'version', label: 'Versão', kind: 'number', width: '90px', align: 'center' },
    { key: 'requires_approval', label: 'Exige aprovação', kind: 'bool', width: '150px', align: 'center' },
    { key: 'updated_at', label: 'Atualizado em', kind: 'datetime', width: '160px' },
  ],
  fields: [
    { key: 'name', label: 'Nome', required: true, maxlength: 200 },
    { key: 'description', label: 'Descrição', type: 'textarea', nullable: true },
    { key: 'requires_approval', label: 'Exige aprovação da equipe', type: 'switch', default: false },
    { key: 'allow_correction', label: 'Permite correção pelo aprendiz', type: 'switch', default: true },
  ],
  filters: [{ param: 'status', label: 'Situação', options: toOptions(FORM_STATUS) }],
  rowActions: [
    {
      label: 'Publicar', icon: 'plus', action: 'update', done: 'Formulário publicado.', hide: row => row['status'] === 'published',
      run: async (row, ctx) => { await ctx.post(`forms/${row['id']}/publish`, {}); return true; },
    },
    {
      label: 'Arquivar', icon: 'remove', action: 'update', done: 'Formulário arquivado.', hide: row => row['status'] === 'archived',
      run: async (row, ctx) => {
        if (!await ctx.confirm('Arquivar formulário', `Arquivar "${row['name']}"? Ele deixa de ser enviado.`, 'Arquivar', true)) return false;
        await ctx.post(`forms/${row['id']}/archive`, {});
        return true;
      },
    },
  ],
};

/** Documentos de uma empresa (consulta; o envio do arquivo é feito pelo aprendiz/empresa ou pelo CI4 até o upload migrar). */
export const PARTNER_DOCUMENTS: CrudConfig = {
  resource: 'partners/:id/documents', module: 'documents', tableKey: 'admin-partner-documents-v1', singular: 'documento', plural: 'Documentos',
  status: false, readOnly: true, noCreate: true, noDataText: 'Nenhum documento desta empresa.',
  columns: [
    { key: 'name', label: 'Documento', minWidth: 260 },
    { key: 'category', label: 'Categoria', width: '180px', get: row => row['category']?.name },
    { key: 'source', label: 'Origem', width: '120px', get: row => (row['source'] === 'partner' ? 'Empresa' : 'ASAM') },
    { key: 'size', label: 'Tamanho', width: '110px', align: 'right', get: row => (row['size'] ? `${Math.max(1, Math.round(row['size'] / 1024))} KB` : '—') },
    { key: 'created_at', label: 'Enviado em', kind: 'datetime', width: '160px' },
    { key: 'download_url', label: 'Arquivo', kind: 'link', width: '100px' },
  ],
  fields: [],
};

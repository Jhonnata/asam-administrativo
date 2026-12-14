import { CrudConfig } from '@shared/crud/models/crud.models';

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

/** Documentos de uma empresa: consulta e envio. */
export const PARTNER_DOCUMENTS: CrudConfig = {
  resource: 'partners/:id/documents', module: 'documents', tableKey: 'admin-partner-documents-v1', singular: 'documento', plural: 'Documentos',
  status: false, readOnly: true, noCreate: true, noDataText: 'Nenhum documento desta empresa.',
  tools: [{ label: 'Enviar documentos', action: 'create', size: 'w40', passResource: true, component: () => import('../../partners/components/document-upload/document-upload.component').then(m => m.DocumentUploadComponent) }],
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

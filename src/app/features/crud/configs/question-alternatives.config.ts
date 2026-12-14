import { CrudConfig } from '@shared/crud/models/crud.models';

/** Alternativas da questão, como a tabela do aside do legado: texto formatado, ordem e correta na célula. */
export const QUESTION_ALTERNATIVES: CrudConfig = {
  resource: 'questions/:id/alternatives', module: 'assessments', tableKey: 'admin-question-alternatives-v2', singular: 'alternativa', plural: 'Alternativas', feminine: true,
  status: false, hardDelete: true,
  form: () => import('../../questions/components/alternative-form/alternative-form.component').then(m => m.AlternativeFormComponent),
  asideSize: 'w50',
  rowName: row => `Alternativa ${row['order'] ?? ''}`.trim(),
  columns: [
    { key: 'description', label: 'Texto', kind: 'markdown', minWidth: 320 },
    { key: 'order', label: 'Ordem', width: '90px', align: 'center', inline: true },
    { key: 'is_correct', label: 'Opção Correta?', width: '130px', align: 'center', inline: 'switch' },
    { key: 'answered', label: 'Já respondida', kind: 'bool', width: '130px', align: 'center' },
  ],
  fields: [],
  deleteNote: 'Alternativa já respondida não pode ser excluída.',
};

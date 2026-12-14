import { CrudConfig } from '@shared/crud/models/crud.models';

/** Tabela do painel "Questões" do legado: ordem, pontuação e temporizador editáveis na linha, "Publicado?" no switch. */
export const KNOWLEDGE_TEST_QUESTIONS: CrudConfig = {
  resource: 'knowledge-tests/:id/questions', module: 'assessments', tableKey: 'admin-knowledge-test-questions-v2', singular: 'questão do teste', plural: 'Questões do teste', feminine: true,
  status: false, hardDelete: true, noCreate: true, noEdit: true, idKey: 'question_id', rowName: row => String(row['name'] ?? ''),
  columns: [
    { key: 'name', label: 'Questão', minWidth: 280 },
    { key: 'order', label: 'Ordem', width: '90px', align: 'center', inline: true },
    { key: 'score', label: 'Pontuação', width: '110px', align: 'center', inline: true },
    { key: 'timeout', label: 'Temporizador', width: '120px', align: 'center', inline: true },
    { key: 'published', label: 'Publicado?', width: '110px', align: 'center', inline: 'switch' },
  ],
  fields: [],
};

import { QUESTION_STYLES, styleLabel } from '@shared/configs/question-styles';
import { QUESTION_ALTERNATIVES } from './question-alternatives.config';
import { CrudColumn, CrudConfig, CrudField, CrudOption, CrudRow, DetailConfig } from '@shared/crud/models/crud.models';
import { BIG_FIVE_TRAITS, PERSONALITY_TYPES, TRAIT_OPTIONS, traitLabel } from '@shared/configs/personality-traits.configs';
import { PersonalityAlternative } from '@shared/models/personality-traits.models';

const date = (key: string, label: string): CrudColumn => ({ key, label, kind: 'date', width: '130px', sort: key });
const active: CrudField = { key: 'activated', label: 'Ativo', type: 'switch', default: true };
const published: CrudField = { key: 'published', label: 'Publicado', type: 'switch', default: false };
const PUBLISHED_TONES = { true: { label: 'Publicado', tone: 'g' }, false: { label: 'Rascunho', tone: 'n' } };
const publishedColumn: CrudColumn = { key: 'published', label: 'Situação', kind: 'tone', map: PUBLISHED_TONES, width: '130px', align: 'center' };
const PUBLISHED_FILTER = { param: 'published', label: 'Publicação', options: [{ id: 1, text: 'Publicados' }, { id: 0, text: 'Rascunhos' }] };

export const QUESTIONS: CrudConfig = {
  resource: 'questions', module: 'assessments', tableKey: 'admin-questions-v2', singular: 'questão', plural: 'Questões', feminine: true,
  // como o legado (question.questions.js): título, nota e estilo editáveis na tabela; conteúdo e alternativas em Markdown
  form: () => import('../../questions/components/question-form/question-form.component').then(m => m.QuestionFormComponent),
  asideSize: 'w60',
  columns: [
    { key: 'name', label: 'Título', sort: 'name', minWidth: 360, inline: true },
    { key: 'grade', label: 'Nota', sort: 'grade', width: '90px', align: 'center', inline: true },
    { key: 'style', label: 'Estilo Questão', width: '190px', align: 'center', inline: 'select', options: QUESTION_STYLES },
    { key: 'multiple_choice', label: 'Múltipla Escolha?', kind: 'bool', width: '140px', align: 'center' },
    date('created_at', 'Criada em'),
  ],
  fields: [],
  filters: [{ param: 'style', label: 'Estilo', options: QUESTION_STYLES }],
  rowActions: [{ label: 'Visualizar Questão', icon: 'book', size: 'w60', title: row => `Questão: ${row['name']}`, component: () => import('../../questions/components/question-view/question-view.component').then(m => m.QuestionViewComponent) }],
  toggleActive: true,
  deleteNote: 'Questão usada em quiz ou teste não pode ser excluída: desative-a.',
};

export const QUESTION_DETAIL: DetailConfig = {
  resource: 'questions',
  module: 'assessments',
  title: row => row['name'],
  subtitle: row => row['description'] ?? '',
  back: { label: 'Voltar para questões', route: '/academico/questoes' },
  edit: QUESTIONS,
  summary: [
    { label: 'Estilo', value: row => styleLabel(row['style']) },
    { label: 'Nota', value: row => row['grade'] },
    { label: 'Usada em testes', value: row => row['usage'] ? Object.values(row['usage'] as Record<string, number>).reduce((sum, count) => sum + Number(count || 0), 0) : 0 },
    { label: 'Pendências', value: row => (row['issues'] as string[] | undefined)?.join('; ') || null },
  ],
  tabs: [{ key: 'alternatives', label: 'Alternativas', crud: QUESTION_ALTERNATIVES }],
};

// Testes de Conhecimento (legado KnowledgeTest): título, temporizador e pontuação editáveis na linha; "Questões" no painel lateral.
export const KNOWLEDGE_TESTS: CrudConfig = {
  resource: 'knowledge-tests', module: 'assessments', tableKey: 'admin-knowledge-tests-v2', singular: 'teste de conhecimento', plural: 'Testes de Conhecimento',
  form: () => import('../../knowledge-tests/components/knowledge-test-form/knowledge-test-form.component').then(m => m.KnowledgeTestFormComponent),
  asideSize: 'w60',
  columns: [
    { key: 'name', label: 'Título', sort: 'name', minWidth: 320, detail: row => row['description'] ? String(row['description']).replace(/<[^>]*>|&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140) : '' },
    { key: 'timeout', label: 'Temporizador', width: '120px', align: 'center', inline: true },
    { key: 'score', label: 'Pontuação', width: '110px', align: 'center', inline: true, get: row => row['score'] === null || row['score'] === undefined ? '' : String(row['score']).replace('.', ',') },
    { key: 'question_count', label: 'Questões', width: '100px', align: 'center', get: row => String((row['summary'] as Record<string, unknown> | undefined)?.['question_count'] ?? 0) },
    publishedColumn,
    date('created_at', 'Criado em'),
  ],
  fields: [],
  filters: [PUBLISHED_FILTER],
  rowActions: [
    { label: 'Questões', icon: 'badge', size: 'w60', title: row => `Teste de Conhecimento: ${row['name']}`, component: () => import('../../knowledge-tests/components/knowledge-test-questions/knowledge-test-questions.component').then(m => m.KnowledgeTestQuestionsComponent) },
    { label: 'Abrir', icon: 'open', route: row => ['/academico/avaliacoes', row['id']] },
  ],
  toggleActive: true,
  rowName: row => String(row['name'] ?? ''),
  deleteNote: 'Teste já respondido não pode ser excluído: desative-o.',
};

const TEST_QUESTIONS = (resource: string, module: string, key: string): CrudConfig => ({
  resource, module, tableKey: key, singular: 'questão do teste', plural: 'Questões do teste', feminine: true, status: false, hardDelete: true, idKey: 'question_id',
  columns: [
    { key: 'order', label: 'Ordem', kind: 'number', width: '90px', align: 'center' },
    { key: 'name', label: 'Questão', minWidth: 360 },
    { key: 'style', label: 'Tipo', width: '130px' },
    { key: 'score', label: 'Nota', kind: 'number', width: '90px', align: 'center' },
    { key: 'published', label: 'Publicada', kind: 'bool', width: '120px', align: 'center' },
  ],
  fields: [
    { key: 'question_id', label: 'Questão', type: 'select', required: true, lookup: true, onlyCreate: true, source: { resource: 'questions', params: { active: 1 } } },
    { key: 'score', label: 'Nota', type: 'number', min: 0, default: 1, span: 1 },
    { key: 'order', label: 'Ordem', type: 'number', min: 0, default: 0, span: 1 },
    { key: 'published', label: 'Publicada', type: 'switch', default: true },
  ],
});

export const KNOWLEDGE_TEST_DETAIL: DetailConfig = {
  resource: 'knowledge-tests',
  module: 'assessments',
  title: row => row['name'],
  subtitle: row => row['description'] ?? '',
  back: { label: 'Voltar para avaliações', route: '/academico/avaliacoes' },
  edit: KNOWLEDGE_TESTS,
  summary: [
    { label: 'Situação', value: row => String(row['published']), kind: 'tone', map: PUBLISHED_TONES },
    { label: 'Nota máxima', value: row => row['score'] },
    { label: 'Tempo', value: row => row['timeout'] },
    { label: 'Disponível de', value: row => row['started_at'], kind: 'datetime' },
    { label: 'Disponível até', value: row => row['finish_at'], kind: 'datetime' },
  ],
  tabs: [{ key: 'questions', label: 'Questões', crud: TEST_QUESTIONS('knowledge-tests/:id/questions', 'assessments', 'admin-knowledge-test-questions-v1') }],
};

// Teste de Personalidade (legado PersonalityTest): uma tela com as abas Testes, Questões e Mensagens.
export const PERSONALITY_TESTS: CrudConfig = {
  resource: 'personality-tests', module: 'personality-tests', tableKey: 'admin-personality-tests-v2', singular: 'teste de personalidade', plural: 'Testes de personalidade',
  form: () => import('../../personality/components/personality-test-form/personality-test-form.component').then(m => m.PersonalityTestFormComponent),
  asideSize: 'w60',
  columns: [
    { key: 'name', label: 'Título', sort: 'name', minWidth: 280, inline: true },
    { key: 'description', label: 'Descrição', minWidth: 320, inline: 'textarea' },
    { key: 'type', label: 'Tipo', width: '110px', align: 'center', get: row => typeLabel(row['type']) },
    { key: 'question_count', label: 'Questões', kind: 'number', width: '100px', align: 'center', get: row => row['summary']?.['question_count'] ?? 0 },
    publishedColumn,
  ],
  fields: [],
  filters: [{ param: 'type', label: 'Tipo', options: PERSONALITY_TYPES }, PUBLISHED_FILTER],
  rowActions: [{ label: 'Questões', icon: 'badge', size: 'w50', title: row => `Teste de Personalidade: ${row['name']}`, component: () => import('../../personality/components/personality-test-questions/personality-test-questions.component').then(m => m.PersonalityTestQuestionsComponent) }],
  toggleActive: true,
  deleteNote: 'Teste já respondido ou ligado a um processo seletivo não pode ser excluído: desative-o.',
};

export const PERSONALITY_QUESTIONS: CrudConfig = {
  resource: 'personality-questions', module: 'personality-tests', tableKey: 'admin-personality-questions-v2', singular: 'questão', plural: 'Questões', feminine: true,
  form: () => import('../../personality/components/personality-question-form/personality-question-form.component').then(m => m.PersonalityQuestionFormComponent),
  asideSize: 'w40',
  params: { include: 'alternatives' },
  columns: [
    { key: 'description', label: 'Questão', minWidth: 440, get: row => `${row['description']} (${row['type']})`, detail: row => questionDetail(row) },
    { key: 'test_count', label: 'Em testes', kind: 'number', width: '100px', align: 'center' },
    { key: 'locked', label: 'Respondida', kind: 'bool', width: '110px', align: 'center' },
  ],
  fields: [],
  filters: [{ param: 'type', label: 'Tipo', options: PERSONALITY_TYPES }],
  toggleActive: true,
  deleteNote: 'Questão já respondida não pode ser excluída: desative-a.',
  rowName: row => String(row['description'] ?? ''),
};

export const PERSONALITY_TRAITS: CrudConfig = {
  resource: 'personality-traits', module: 'personality-tests', tableKey: 'admin-personality-traits-v2', singular: 'mensagem', plural: 'Mensagens', feminine: true, status: false,
  form: () => import('../../personality/components/personality-trait-form/personality-trait-form.component').then(m => m.PersonalityTraitFormComponent),
  asideSize: 'w40',
  columns: [
    { key: 'description', label: 'Tipo', minWidth: 240, get: row => row['description'] || traitLabel(row['trait']), detail: row => `Pontuação entre: ${row['min_score']} ↔ ${row['max_score']}` },
    { key: 'message', label: 'Mensagem', minWidth: 380, inline: 'textarea' },
  ],
  fields: [],
  filters: [{ param: 'trait', label: 'Tipo', options: TRAIT_OPTIONS }],
  rowName: row => `${row['description'] || traitLabel(row['trait'])} (${row['min_score']} a ${row['max_score']})`,
  toggleActive: true,
  hardDelete: true,
};

/** Linha das alternativas na aba Questões: o fator (Big Five) e as palavras/escala, como o `titleFormatter` do legado. */
function questionDetail(row: CrudRow): string {
  const alternatives = (row['alternatives'] as PersonalityAlternative[] | undefined) ?? [];
  const factor = alternatives.length && BIG_FIVE_TRAITS.includes(alternatives[0].trait) ? `${traitLabel(alternatives[0].trait)}: ` : '';
  return factor + alternatives.map(item => item.text).join(', ');
}

function typeLabel(type: unknown): string {
  return PERSONALITY_TYPES.find(option => option.id === type)?.text ?? String(type ?? '');
}

const GAME_STYLES: CrudOption[] = [{ id: 'quiz', text: 'Quiz' }, { id: 'canvas', text: 'Canvas' }, { id: 'hybrid', text: 'Híbrido' }];

export const GAMES: CrudConfig = {
  resource: 'games', module: 'assessments', tableKey: 'admin-games-v1', singular: 'jogo', plural: 'Jogos',
  rowActions: [{ label: 'Trilhas, portos e ranking', icon: 'open', route: row => ['/academico/jogos', row['id']] }],
  columns: [
    { key: 'name', label: 'Jogo', sort: 'name', minWidth: 300 },
    { key: 'style', label: 'Estilo', width: '120px' },
    { key: 'score', label: 'Pontos', kind: 'number', width: '100px', align: 'center' },
    publishedColumn,
    date('created_at', 'Criado em'),
  ],
  fields: [
    { key: 'name', label: 'Nome', required: true },
    { key: 'description', label: 'Descrição', type: 'textarea', nullable: true },
    { key: 'style', label: 'Estilo', type: 'select', required: true, default: 'quiz', options: GAME_STYLES, span: 1 },
    { key: 'view', label: 'Visualização', type: 'select', default: 'default', options: [{ id: 'default', text: 'Padrão' }, { id: 'map', text: 'Mapa' }, { id: 'quiz', text: 'Quiz' }, { id: 'canvas', text: 'Canvas' }], span: 1 },
    { key: 'score', label: 'Pontos', type: 'number', min: 0, default: 0, span: 1 },
    { key: 'image_url', label: 'Imagem (link)', type: 'url', nullable: true, span: 1 },
    { key: 'started_at', label: 'Disponível a partir de', type: 'datetime', span: 1 },
    { key: 'finish_at', label: 'Disponível até', type: 'datetime', span: 1 },
    published,
    active,
  ],
  filters: [PUBLISHED_FILTER],
  toggleActive: true,
  asideSize: 'w50',
};

export const QUIZZES: CrudConfig = {
  resource: 'quizzes', module: 'assessments', tableKey: 'admin-quizzes-v1', singular: 'quiz', plural: 'Quizzes',
  columns: [
    { key: 'name', label: 'Quiz', sort: 'name', minWidth: 300 },
    { key: 'score', label: 'Pontos', kind: 'number', width: '100px', align: 'center' },
    { key: 'timeout', label: 'Tempo', width: '110px' },
    publishedColumn,
    date('created_at', 'Criado em'),
  ],
  fields: [
    { key: 'name', label: 'Nome', required: true },
    { key: 'description', label: 'Descrição', type: 'textarea', nullable: true },
    { key: 'help', label: 'Orientações ao aluno', type: 'textarea', nullable: true },
    { key: 'score', label: 'Pontos', type: 'number', min: 0, default: 0, span: 1 },
    { key: 'timeout', label: 'Tempo limite', type: 'time', span: 1 },
    { key: 'class_id', label: 'Turma', type: 'select', lookup: true, source: { resource: 'classes' }, span: 1 },
    { key: 'lesson_id', label: 'Tema', type: 'select', source: { resource: 'lessons', params: { active: 1 } }, span: 1 },
    { key: 'started_at', label: 'Disponível a partir de', type: 'datetime', span: 1 },
    { key: 'finish_at', label: 'Disponível até', type: 'datetime', span: 1 },
    published,
    active,
  ],
  filters: [PUBLISHED_FILTER],
  rowActions: [
    { label: 'Questões', icon: 'open', route: row => ['/academico/quizzes', row['id']] },
    { label: 'Participantes e ranking', icon: 'open', route: row => ['/academico/quizzes', row['id'], 'resultados'] },
  ],
  toggleActive: true,
  asideSize: 'w50',
};

export const QUIZ_DETAIL: DetailConfig = {
  resource: 'quizzes',
  module: 'assessments',
  title: row => row['name'],
  subtitle: row => row['description'] ?? '',
  back: { label: 'Voltar para quizzes', route: '/academico/quizzes' },
  edit: QUIZZES,
  summary: [
    { label: 'Situação', value: row => String(row['published']), kind: 'tone', map: PUBLISHED_TONES },
    { label: 'Pontos', value: row => row['score'] },
    { label: 'Tempo', value: row => row['timeout'] },
    { label: 'Disponível de', value: row => row['started_at'], kind: 'datetime' },
    { label: 'Disponível até', value: row => row['finish_at'], kind: 'datetime' },
  ],
  tabs: [{ key: 'questions', label: 'Questões', crud: TEST_QUESTIONS('quizzes/:id/questions', 'assessments', 'admin-quiz-questions-v1') }],
};

export const CANVAS: CrudConfig = {
  resource: 'canvas', module: 'assessments', tableKey: 'admin-canvas-v1', singular: 'canvas', plural: 'Canvas',
  rowActions: [{ label: 'Trabalhos e ranking', icon: 'open', route: row => ['/academico/canvas', row['id'], 'trabalhos'] }],
  columns: [
    { key: 'name', label: 'Canvas', sort: 'name', minWidth: 300 },
    { key: 'score', label: 'Pontos', kind: 'number', width: '100px', align: 'center' },
    publishedColumn,
    date('created_at', 'Criado em'),
  ],
  fields: [
    { key: 'name', label: 'Nome', required: true },
    { key: 'description', label: 'Descrição', type: 'textarea', nullable: true },
    { key: 'help', label: 'Orientações ao aluno', type: 'textarea', nullable: true },
    { key: 'score', label: 'Pontos', type: 'number', min: 0, default: 0, span: 1 },
    { key: 'timeout', label: 'Tempo limite', type: 'time', span: 1 },
    { key: 'class_id', label: 'Turma', type: 'select', lookup: true, source: { resource: 'classes' }, span: 1 },
    { key: 'lesson_id', label: 'Tema', type: 'select', source: { resource: 'lessons', params: { active: 1 } }, span: 1 },
    { key: 'started_at', label: 'Disponível a partir de', type: 'datetime', span: 1 },
    { key: 'finish_at', label: 'Disponível até', type: 'datetime', span: 1 },
    published,
    active,
  ],
  filters: [PUBLISHED_FILTER],
  toggleActive: true,
  asideSize: 'w50',
};

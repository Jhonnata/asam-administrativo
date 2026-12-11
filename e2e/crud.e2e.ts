import { expect, pickDate, test } from './support/fixtures';

const SCREENS: [string, string, string][] = [
  ['/academico/classificacoes', 'Classificações', 'SOCIOEMOCIONAL'],
  ['/academico/atividades', 'Atividades socioeducativas', 'Comunicação'],
  ['/academico/cursos', 'Cursos', 'Aprendizagem Profissional'],
  ['/academico/grupos-de-turmas', 'Grupo de turmas', 'Grupo 2026'],
  ['/academico/temas', 'Temas', 'Ética no trabalho'],
  ['/academico/certificados', 'Certificados', 'Certificado padrão'],
  ['/academico/avaliacoes-gerais', 'Avaliações gerais', 'Prova de entrada'],
  ['/escolas', 'Escolas', 'ESCOLA ESTADUAL CENTRAL'],
  ['/arquivos/categorias', 'Categorias de documentos', 'Contratos'],
  ['/empresas', 'Empresas', 'EMPRESA PARCEIRA'],
  ['/contratos', 'Contratos', 'CARLA APRENDIZ'],
  ['/processos-de-admissao', 'Processos de admissão', 'Admissão 2026'],
  ['/academico/questoes', 'Questões', 'Qual é a capital do Brasil?'],
  ['/academico/avaliacoes', 'Testes de Conhecimento', 'Prova de português'],
  ['/academico/testes-de-personalidade', 'Teste de Personalidade', 'DISC 2026'],
  ['/academico/jogos', 'Jogos', 'Jornada do Trabalho'],
  ['/academico/quizzes', 'Quizzes', 'Quiz de ética'],
  ['/academico/canvas', 'Canvas', 'Mapa de empatia'],
  ['/site/sliders', 'Sliders', 'Slide de boas-vindas'],
  ['/site/menu', 'Menu do site', 'Quem somos'],
  ['/site/faq', 'Perguntas frequentes', 'Quem pode ser aprendiz?'],
  ['/site/depoimentos', 'Depoimentos', 'Maria Souza'],
  ['/site/parceiros', 'Parceiros do site', 'Parceiro Vitrine'],
  ['/site/paginas', 'Páginas do site', 'Política de privacidade'],
  ['/site/noticias', 'Notícias', 'ASAM abre vagas'],
  ['/processos-seletivos/lista', 'Processos seletivos', 'Triagem 2026'],
  ['/relatorios', 'Relatórios', 'Aprendizes por empresa'],
  ['/turmas', 'Turmas', 'Turma Manhã 2026 - (SEGUNDA)'],
  ['/faltas', 'Controle de faltas', 'DAVI FALTOSO'],
  ['/fluxos-de-trabalho', 'Fluxos de trabalho', 'Evolução de turma'],
  ['/ocorrencias', 'Ocorrências', 'DAVI FALTOSO'],
  ['/formularios', 'Formulários', 'Termo de imagem'],
  ['/auditoria', 'Auditoria', 'Ana Admin'],
];

/** Parâmetros da última requisição gravada pelo mock, como objeto. */
const params = (request?: { query: URLSearchParams }) => Object.fromEntries(request?.query ?? []);

test.describe('cadastros genéricos', () => {
  test.beforeEach(async ({ loggedIn, api }) => {
    void loggedIn;
    api.permissions = { ...api.permissions, reports: ['view', 'export', 'create', 'update', 'delete'] };
  });

  for (const [path, title, row] of SCREENS) {
    test(`${path} lista os registros da v2`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('h1')).toHaveText(title);
      await expect(page.getByText(row, { exact: true }).first()).toBeVisible();
    });
  }

  test('curso novo: exige as atividades, grava o curso e liga cada atividade', async ({ page, api }) => {
    await page.goto('/academico/cursos');
    await page.getByTestId('new').click();
    const form = page.getByTestId('crud-form');
    await form.getByTestId('save').click();
    await expect(form).toContainText('Você deve informar o nome do curso.');
    await expect(form).toContainText('Você deve informar as disciplinas.');
    await form.getByTestId('field-name').locator('input').fill('Curso de teste');
    await form.getByTestId('field-modality_id').click();
    await page.getByText('Presencial', { exact: true }).last().click();
    await form.getByTestId('field-duration').locator('input').fill('120');
    await form.getByTestId('field-subjects').click();
    await page.getByRole('checkbox', { name: 'Cidadania' }).check();
    await page.keyboard.press('Escape');
    await form.getByTestId('save').click();
    await expect(page.getByText('Registro criado.')).toBeVisible();
    expect(api.last('POST', 'courses')?.body).toMatchObject({ name: 'Curso de teste', modality_id: 1, duration: 120 });
    expect(api.requests.some(request => request.method === 'PUT' && /^courses\/\d+\/subjects\/2$/.test(request.path))).toBe(true);
    expect(api.last('GET', 'modalities')?.query.get('all')).toBe('1');
  });

  test('curso: atividades socioeducativas com classificações nova, existente, edição e remoção', async ({ page, api }) => {
    await page.goto('/academico/cursos');
    await page.getByRole('button', { name: 'Atividades socioeducativas' }).first().click();
    const panel = page.getByTestId('course-subjects');
    await expect(panel.getByTestId('course-subject-1')).toContainText('SE · 70%');

    await panel.getByTestId('classify-new-1').click();
    await panel.getByTestId('classify-name').locator('input').fill('pleno');
    await panel.getByTestId('classify-abbreviation').locator('input').fill('pl');
    await panel.getByTestId('classify-performance').locator('input').fill('150');
    await panel.getByTestId('classify-description').fill('Atende ao esperado.');
    await panel.getByTestId('classify-save').click();
    await expect(panel.getByTestId('classify-error')).toHaveText('Informe corretamente a porcentagem no formato 99.99.');
    await panel.getByTestId('classify-performance').locator('input').fill('80.5');
    await panel.getByTestId('classify-save').click();
    await expect(panel.getByTestId('course-subject-1')).toContainText('PL · 80.5%');
    expect(api.last('POST', 'subjects/1/courses/1/classifications')?.body).toMatchObject({ name: 'PLENO', abbreviation: 'PL', performance: 80.5 });

    await panel.getByTestId('classify-list-1').click();
    await panel.getByLabel('Performance de SOCIOEMOCIONAL').fill('65');
    await panel.getByTestId('classify-row-1').getByRole('button', { name: 'Salvar' }).click();
    await expect(panel.getByTestId('course-subject-1')).toContainText('SE · 65%');
    expect(api.last('PUT', 'subjects/1/courses/1/classifications/1')?.body).toEqual({ performance: 65 });
    await panel.getByTestId('classify-row-1').getByRole('button', { name: 'Remover' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Remover' }).click();
    await expect(panel.getByTestId('course-subject-1')).not.toContainText('SE ·');

    await panel.getByTestId('subjects-add-select').click();
    await page.getByRole('checkbox', { name: 'Cidadania' }).check();
    await page.keyboard.press('Escape');
    await panel.getByTestId('subjects-add').click();
    await expect(panel.getByTestId('course-subject-2')).toBeVisible();
    await panel.getByTestId('subject-remove-2').click();
    await expect(page.getByRole('alertdialog')).toContainText('Realmente deseja remover esta Atividade Socioeducativa do curso?');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Remover' }).click();
    await expect(panel.getByTestId('course-subject-2')).toHaveCount(0);
    expect(api.last('DELETE', 'courses/1/subjects/2')).toBeTruthy();
  });

  test('curso: cadastrar atividade socioeducativa já com classificações', async ({ page, api }) => {
    await page.goto('/academico/cursos');
    await page.getByRole('button', { name: 'Cadastrar Atividade Socioeducativa' }).first().click();
    const form = page.getByTestId('new-subject-form');
    await form.getByTestId('new-subject-save').click();
    await expect(form.getByTestId('new-subject-error')).toHaveText('Você deve informar o nome da Atividade Socioeducativa.');
    await form.getByTestId('new-subject-name').locator('input').fill('Oratória');
    await form.getByTestId('rich-text-area').fill('Falar em público');
    await form.getByTestId('new-subject-add-classification').click();
    const item = form.getByTestId('new-classification-0');
    await item.getByLabel('Nome *').fill('bom');
    await item.getByLabel('Código *').fill('b');
    await item.getByLabel('Performance (%) *').fill('60');
    await item.locator('textarea').fill('Bom desempenho');
    await form.getByTestId('new-subject-save').click();
    await expect(form).toHaveCount(0);
    expect(api.last('POST', 'subjects')?.body).toMatchObject({
      name: 'Oratória', course_id: '1', classifications: [{ name: 'BOM', abbreviation: 'B', performance: 60, description: 'Bom desempenho' }],
    });
  });

  test('certificados: miniatura, curingas, texto obrigatório, aviso ao excluir e visualização', async ({ page, api }) => {
    await page.goto('/academico/cursos');
    await page.getByRole('button', { name: 'Certificados' }).click();
    await expect(page).toHaveURL(/academico\/certificados/);
    await page.getByTestId('new').click();
    const form = page.getByTestId('crud-form');
    await expect(form.getByTestId('certificate-wildcards')).toContainText('{workloadPercent}');
    await form.getByTestId('save').click();
    await expect(form).toContainText('Você deve informar o texto.');
    await form.getByTestId('field-name').locator('input').fill('Modelo 2');
    await form.getByTestId('field-template').fill('no curso de {course}');
    await form.getByTestId('save').click();
    await expect(page.getByText('Registro criado.')).toBeVisible();
    expect(api.last('POST', 'certificates')?.body).toMatchObject({ name: 'Modelo 2', template: 'no curso de {course}', position: 'center' });

    await page.getByRole('button', { name: 'Excluir' }).first().click();
    await expect(page.getByRole('alertdialog')).toContainText('deleta o template de todos os cursos');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancelar' }).click();

    await page.evaluate(() => {
      const frame = document.createElement('iframe');
      frame.id = 'preview';
      document.body.appendChild(frame);
      window.open = () => frame.contentWindow;
    });
    await page.getByRole('button', { name: 'Visualizar' }).first().click();
    const preview = page.frameLocator('#preview');
    await expect(preview.locator('body')).toContainText('Camilly Kathleen Freitas Nascimento');
  });

  test('classificação: nome e código em maiúsculas, descrição obrigatória e aviso ao excluir', async ({ page, api }) => {
    await page.goto('/academico/classificacoes');
    await page.getByTestId('new').click();
    const form = page.getByTestId('crud-form');
    await expect(form.getByTestId('field-abbreviation').locator('input')).toHaveAttribute('placeholder', 'Ex.: PL');
    await form.getByTestId('field-name').locator('input').fill('pleno');
    await form.getByTestId('field-abbreviation').locator('input').fill('pl');
    await form.getByTestId('field-description').fill('Atende ao esperado.');
    await form.getByTestId('save').click();
    await expect(page.getByText('Registro criado.')).toBeVisible();
    expect(api.last('POST', 'classifications')?.body).toMatchObject({ name: 'PLENO', abbreviation: 'PL', description: 'Atende ao esperado.' });

    await page.getByRole('button', { name: 'Excluir' }).first().click();
    await expect(page.getByRole('alertdialog')).toContainText('não pode ser excluída');
  });

  test('atividade socioeducativa: descrição do editor aparece como texto e o aviso de exclusão fala dos cursos', async ({ page }) => {
    await page.goto('/academico/atividades');
    await expect(page.getByText('Fala e escrita', { exact: true })).toBeVisible();
    await expect(page.getByText('MsoNormal')).toHaveCount(0);
    await page.getByRole('button', { name: 'Excluir' }).first().click();
    await expect(page.getByRole('alertdialog')).toContainText('retire-a dos cursos');
  });

  test('edita, exclui e restaura', async ({ page, api }) => {
    await page.goto('/academico/temas');
    await page.getByRole('button', { name: 'Editar' }).first().click();
    const form = page.getByTestId('crud-form');
    await expect(form.getByTestId('field-name').locator('input')).toHaveValue('Ética no trabalho');
    await form.getByTestId('field-name').locator('input').fill('Ética e cidadania');
    await form.getByTestId('save').click();
    await expect(page.getByText('Registro atualizado.')).toBeVisible();
    expect(api.last('PATCH', 'lessons/1')?.body).toMatchObject({ name: 'Ética e cidadania', description: null });

    await page.getByRole('button', { name: 'Excluir' }).first().click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir' }).click();
    await expect(page.getByText('Registro excluído.')).toBeVisible();
    expect(api.last('DELETE', 'lessons/1')).toBeTruthy();
    await page.getByRole('button', { name: 'Excluídos' }).click();
    await page.getByRole('button', { name: 'Restaurar' }).first().click();
    await expect(page.getByText('Registro restaurado.')).toBeVisible();
  });

  test('grupo de turmas novo: curso, turmas por letra e sala de cada atividade', async ({ page, api }) => {
    await page.goto('/academico/grupos-de-turmas');
    await page.getByTestId('new').click();
    const form = page.getByTestId('crud-form');
    await form.getByTestId('save').click();
    await expect(form).toContainText('Você deve informar o nome.');
    await form.getByTestId('field-name').locator('input').fill('grupo 3');
    await form.getByTestId('field-course_id').click();
    await page.getByText('Aprendizagem Profissional', { exact: true }).last().click();
    const room = form.getByTestId('classroom-1');
    await expect(room).toContainText('Comunicação | Educador');
    await room.getByLabel('Comunicação | Carga Horária (minutos)').fill('360');
    await form.getByTestId('save').click();
    await expect(page.getByText('Registro criado.')).toBeVisible();
    expect(api.last('POST', 'class-groups')?.body).toMatchObject({
      name: 'GRUPO 3', course_id: 1, only_with_contract: false, ambiance: false, class_letters: [], days_of_week: [],
      classrooms: [{ subject_id: 1, employee_id: null, workload: 360, lesson_ids: [] }],
    });
  });

  test('grupo de turmas: turma de empresa mostra os dias da semana', async ({ page }) => {
    await page.goto('/academico/grupos-de-turmas');
    await page.getByTestId('new').click();
    const form = page.getByTestId('crud-form');
    await form.getByTestId('field-course_id').click();
    await page.getByText('Aprendizagem Profissional', { exact: true }).last().click();
    await expect(form.getByTestId('field-days_of_week')).toHaveCount(0);
    await form.getByTestId('field-only_with_contract').locator('input').check({ force: true });
    await expect(form.getByTestId('field-days_of_week')).toBeVisible();
  });

  test('grupo de turmas: ver turmas do grupo, cadastrar turma e aviso ao excluir o grupo', async ({ page, api }) => {
    await page.goto('/academico/grupos-de-turmas');
    await page.getByRole('button', { name: 'Excluir' }).first().click();
    await expect(page.getByRole('alertdialog')).toContainText('Grupo com turmas não pode ser excluído');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancelar' }).click();

    await page.getByRole('button', { name: 'Ver Turmas' }).first().click();
    const panel = page.getByTestId('group-classes');
    await expect(panel).toContainText('TURMA 3ª A');
    await expect(panel).not.toContainText('Turma Manhã 2026');
    expect(api.last('GET', 'classes')?.query.get('module_id')).toBe('1');

    await panel.getByTestId('new').click();
    const form = page.getByTestId('crud-form').last();
    await form.getByTestId('field-name').locator('input').fill('turma b');
    await form.getByTestId('save').click();
    await expect(form).toContainText('Você deve informar o nome da turma');
    await expect(form).toContainText('Informe da data de Início');
    await form.getByTestId('field-minimum_grades').locator('input').fill('605');
    await expect(form.getByTestId('field-minimum_grades').locator('input')).toHaveValue('60.5');
  });

  test('detalhe da empresa: resumo e aba de contatos com cadastro', async ({ page, api }) => {
    await page.goto('/empresas/1');
    await expect(page.getByTestId('detail-title')).toHaveText('EMPRESA PARCEIRA');
    await expect(page.getByText('RITA RH')).toBeVisible();
    await page.getByTestId('new').click();
    const form = page.getByTestId('crud-form');
    await form.getByTestId('field-name').locator('input').fill('JOÃO COMPRAS');
    await form.getByTestId('field-cell_phone').locator('input').fill('11977776666');
    await form.getByTestId('save').click();
    await expect(page.getByText('Registro criado.')).toBeVisible();
    expect(api.last('POST', 'partners/1/contacts')?.body).toMatchObject({ name: 'JOÃO COMPRAS', cell_phone: '(11) 97777-6666', mailing: true });
    await page.getByTestId('tab-billing').click();
    await expect(page.getByText('Cota de janeiro')).toBeVisible();
  });

  test('questão nova: título e conteúdo obrigatórios e alternativas em Markdown na ordem', async ({ page, api }) => {
    await page.goto('/academico/questoes');
    await page.getByTestId('new').click();
    const form = page.getByTestId('crud-form');
    await form.getByTestId('save').click();
    await expect(form.getByText('Você deve informar o título.')).toBeVisible();
    await expect(form.getByText('Informe o conteúdo da questão')).toBeVisible();

    await form.getByTestId('field-name').locator('input').fill('Capital do Brasil');
    await form.getByTestId('field-grade').locator('input').fill('5.3');
    await form.locator('[data-testid=field-description] .toastui-editor-ww-container .ProseMirror').click();
    await page.keyboard.type('Qual é a capital?');
    await form.getByTestId('add-alternative').click();
    await form.getByTestId('add-alternative').click();
    await form.locator('[data-testid=alternative-description-1] .toastui-editor-ww-container .ProseMirror').click();
    await page.keyboard.type('Brasília');
    await form.locator('[data-testid=alternative-description-2] .toastui-editor-ww-container .ProseMirror').click();
    await page.keyboard.type('Rio de Janeiro');
    await form.getByTestId('alternative-correct-1').locator('input').check({ force: true });
    await form.getByTestId('save').click();
    await expect(page.getByText('Registro criado.')).toBeVisible();
    expect(api.last('POST', 'questions')?.body).toMatchObject({
      name: 'Capital do Brasil', style: 'radio', grade: 5.3, description: 'Qual é a capital?',
      alternatives: [{ description: 'Brasília', is_correct: true, order: 1 }, { description: 'Rio de Janeiro', is_correct: false, order: 2 }],
    });
  });

  test('visualizar questão: alternativas com texto formatado e prévia', async ({ page }) => {
    await page.goto('/academico/questoes');
    await page.getByRole('button', { name: 'Visualizar Questão' }).first().click();
    const view = page.getByTestId('question-view');
    await expect(view.getByText('Opção Correta?')).toBeVisible();
    await expect(view.getByTestId('question-preview').getByText('Qual é a capital do Brasil?')).toBeVisible();
    await expect(view.getByTestId('preview-alternative-1').locator('input[type=radio]')).toBeVisible();
    await expect(view.getByTestId('preview-alternative-1').locator('strong')).toHaveText('Brasília');
  });

  test('teste de personalidade: abas, questão DISC com as quatro palavras e mensagem por faixa', async ({ page, api }) => {
    await page.goto('/academico/questoes-de-personalidade');
    await expect(page.getByTestId('tab-questoes')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Prefiro trabalhar em equipe (DISC)')).toBeVisible();
    await expect(page.getByText('Competitivo, Persuasivo, Paciente, Detalhista')).toBeVisible();

    await page.getByTestId('new').click();
    const form = page.getByTestId('crud-form');
    await form.getByTestId('save').click();
    await expect(form.getByText('Informe a questão')).toBeVisible();
    await expect(form.getByText('Selecione o tipo do teste')).toBeVisible();
    await form.getByTestId('field-description').locator('input').fill('Escolha a palavra que melhor descreve você:');
    await form.getByTestId('field-type').click();
    await page.getByText('DISC', { exact: true }).last().click();
    for (const [trait, word] of [['D', 'Ousado'], ['I', 'Alegre'], ['S', 'Calmo'], ['C', 'Preciso']]) {
      await form.getByTestId(`option-${trait}`).locator('input').fill(word);
    }
    await form.getByTestId('save').click();
    await expect(page.getByText('Registro criado.')).toBeVisible();
    expect(api.last('POST', 'personality-questions')?.body).toEqual({
      description: 'Escolha a palavra que melhor descreve você:', type: 'DISC',
      alternatives: [{ text: 'Ousado', trait: 'D', score: 1 }, { text: 'Alegre', trait: 'I', score: 2 }, { text: 'Calmo', trait: 'S', score: 3 }, { text: 'Preciso', trait: 'C', score: 4 }],
    });

    await page.getByTestId('tab-mensagens').click();
    await expect(page.getByText('Pontuação entre: 0 ↔ 30')).toBeVisible();
    await page.getByTestId('new').click();
    const message = page.getByTestId('crud-form');
    await message.getByTestId('save').click();
    await expect(message.getByText('Informe o tipo')).toBeVisible();
    await expect(message.getByText('Informe a mensagem')).toBeVisible();
    await expect(message.getByText('Informe o valor mínimo')).toBeVisible();
    await message.getByTestId('field-trait').click();
    await page.getByText('Abertura para experiências', { exact: true }).last().click();
    await message.getByTestId('field-min_score').locator('input').fill('0');
    await message.getByTestId('field-max_score').locator('input').fill('9');
    await message.getByTestId('field-message').locator('textarea').fill('Você prefere a rotina.');
    await message.getByTestId('save').click();
    await expect(message.getByText('O valor deve estar entre 0 e 5')).toBeVisible();
    await message.getByTestId('field-max_score').locator('input').fill('3');
    await message.getByTestId('save').click();
    await expect(page.getByText('Registro criado.')).toBeVisible();
    expect(api.last('POST', 'personality-traits')?.body).toEqual({ trait: 'Openness', description: 'Abertura para experiências', min_score: 0, max_score: 3, message: 'Você prefere a rotina.' });
  });

  test('teste de personalidade novo: tipo antes das questões, que entram na ordem da lista', async ({ page, api }) => {
    await page.goto('/academico/testes-de-personalidade');
    await page.getByTestId('new').click();
    const form = page.getByTestId('crud-form');
    await form.getByTestId('add-test-question').click();
    await expect(form.getByTestId('questions-error')).toHaveText('Você deve selecionar o tipo do teste.');
    await form.getByTestId('field-name').locator('input').fill('DISC turma B');
    await form.getByTestId('field-type').click();
    await page.getByText('DISC', { exact: true }).last().click();
    await form.getByTestId('add-test-question').click();
    await form.getByTestId('save').click();
    await expect(form.getByTestId('questions-error')).toHaveText('Informe a questão');
    await form.getByTestId('test-question-select-1').click();
    await page.getByText('Prefiro trabalhar em equipe - (Competitivo: D, Persuasivo: I, Paciente: S, Detalhista: C)', { exact: true }).last().click();
    await form.getByTestId('save').click();
    await expect(page.getByText('Registro criado.')).toBeVisible();
    expect(api.last('POST', 'personality-tests')?.body).toEqual({ name: 'DISC turma B', type: 'DISC', description: null, questions: [{ question_id: 1, order: 1 }] });
    expect(api.last('GET', 'personality-questions')?.query.get('type')).toBe('DISC');
  });

  test('questões de um teste de personalidade: adicionar com ordem no painel', async ({ page, api }) => {
    await page.goto('/academico/testes-de-personalidade');
    await page.getByRole('button', { name: 'Questões' }).first().click();
    const panel = page.getByTestId('personality-test-questions-panel');
    await expect(panel.getByText('Nenhuma questão neste teste.')).toBeVisible();
    await panel.getByTestId('test-question-open').click();
    const form = page.getByTestId('add-test-question-form');
    await form.getByTestId('test-question-add').click();
    await expect(form.getByText('Informe a questão')).toBeVisible();
    await form.getByTestId('test-question-select').click();
    await page.getByText('Prefiro trabalhar em equipe - (Competitivo: D, Persuasivo: I, Paciente: S, Detalhista: C)', { exact: true }).last().click();
    await form.getByTestId('test-question-order').locator('input').fill('2');
    await form.getByTestId('test-question-add').click();
    await expect(panel.getByTestId('test-question-row-1')).toContainText('Prefiro trabalhar em equipe');
    await expect(panel.getByTestId('test-question-row-1')).toContainText('Competitivo: D');
    expect(api.last('POST', 'personality-tests/1/questions')?.body).toEqual({ question_id: 1, order: 2 });
  });

  test('detalhe da questão: alternativas', async ({ page }) => {
    await page.goto('/academico/questoes/1');
    await expect(page.getByTestId('detail-title')).toHaveText('Qual é a capital do Brasil?');
    await expect(page.getByText('Brasília')).toBeVisible();
  });

  test('questões de uma avaliação usam o identificador question_id', async ({ page, api }) => {
    await page.goto('/academico/avaliacoes/1');
    await expect(page.getByText('Qual é a capital do Brasil?')).toBeVisible();
    await page.getByRole('button', { name: 'Excluir' }).first().click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir' }).click();
    await expect.poll(() => api.last('DELETE', 'knowledge-tests/1/questions/1')).toBeTruthy();
  });

  test('teste de conhecimento novo: pontuação com vírgula somada das questões', async ({ page, api }) => {
    await page.goto('/academico/avaliacoes');
    await page.getByTestId('new').click();
    const form = page.getByTestId('crud-form');
    await form.getByTestId('save').click();
    await expect(form.getByText('Você deve informar o título.')).toBeVisible();
    await expect(form.getByText('Você deve informar a pontuação.')).toBeVisible();
    await expect(form.getByText('Informe a descrição do teste.')).toBeVisible();
    await form.getByTestId('field-name').locator('input').fill('TR1 - Português');
    await form.getByTestId('field-timeout').locator('input').fill('25:00');
    await form.getByTestId('rich-text-area').fill('Leitura e interpretação');
    await form.getByTestId('add-test-question').click();
    await form.getByTestId('test-question-select-1').click();
    await page.getByText('Qual é a capital do Brasil?', { exact: true }).last().click();
    await form.getByTestId('test-question-score-1').locator('input').fill('2,5');
    await expect(form.getByTestId('field-score').locator('input')).toHaveValue('2,5');
    await form.getByTestId('save').click();
    await expect(form.getByText('Informe o tempo no formato 00:05:00.')).toBeVisible();
    await form.getByTestId('field-timeout').locator('input').fill('00:30:00');
    await form.getByTestId('save').click();
    await expect(page.getByText('Registro criado.')).toBeVisible();
    expect(api.last('POST', 'knowledge-tests')?.body).toEqual({
      name: 'TR1 - Português', score: 2.5, timeout: '00:30:00', published: false, description: 'Leitura e interpretação',
      questions: [{ question_id: 1, score: 2.5, timeout: null, published: true, order: 0 }],
    });
  });

  test('questões de um teste de conhecimento: adicionar no painel e publicar na célula', async ({ page, api }) => {
    await page.goto('/academico/avaliacoes');
    await page.getByRole('button', { name: 'Questões' }).first().click();
    const panel = page.getByTestId('knowledge-test-questions-panel');
    await expect(panel.getByText('Qual é a capital do Brasil?')).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Editar' })).toHaveCount(0);
    await panel.getByTestId('test-question-open').click();
    const form = page.getByTestId('add-test-question-form');
    await form.getByTestId('test-question-add').click();
    await expect(form.getByTestId('test-question-problem')).toHaveText('Informe a questão');
    await form.getByTestId('test-question-select').click();
    await page.getByText('Qual é a capital do Brasil?', { exact: true }).last().click();
    await form.getByTestId('test-question-order').locator('input').fill('3');
    await form.getByTestId('test-question-score').locator('input').fill('1,5');
    await form.getByTestId('test-question-add').click();
    await expect(panel.getByText('Questão adicionada ao teste.')).toBeVisible();
    expect(api.last('POST', 'knowledge-tests/1/questions')?.body).toEqual({ question_id: 1, score: 1.5, published: true, order: 3 });
    await panel.getByRole('row', { name: /Qual é a capital do Brasil\?/ }).first().locator('input[type=checkbox]').click();
    await expect.poll(() => api.last('PATCH', 'knowledge-tests/1/questions/1')?.body).toEqual({ published: false });
  });

  test('contratos: colunas do legado, status colorido e filtros guardados na sessão', async ({ page, api }) => {
    await page.goto('/contratos');
    const row = page.getByRole('row', { name: /CARLA APRENDIZ/ }).first();
    await expect(row).toContainText('123.456.789-09');
    await expect(row).toContainText('Nome Fantasia: PARCEIRA');
    await expect(row).toContainText('Turma Manhã 2026');
    await expect(row).toContainText(/\d+ (meses|mês)/);
    await expect(row.getByText('Em Andamento')).toBeVisible();
    for (const header of [/^Aprendiz/, /^Empresa/, /^Departamento/, /^Turma\(s\)/, /^Tempo/, /^Início/, /^Término/, /^Status/, /^Folha\?/]) {
      await expect(page.getByRole('columnheader', { name: header }).first()).toBeVisible();
    }
    await expect(page.getByRole('columnheader', { name: 'Situação' })).toHaveCount(0);

    await page.getByTestId('contracts-filters').click();
    await page.getByTestId('contracts-preset-current').click();
    await expect(page.getByTestId('contracts-filter-count')).toHaveText('2');
    await expect.poll(() => api.last('GET', 'contracts')?.query.get('period_field')).toBe('both');
    expect(api.last('GET', 'contracts')?.query.get('period_from')).toMatch(/^\d{4}-\d{2}-01$/);

    await page.reload();
    await expect(page.getByTestId('contracts-filter-panel')).toBeVisible();
    await expect(page.getByTestId('contracts-filter-count')).toHaveText('2');
    await page.getByTestId('contracts-filter-clear').click();
    await expect(page.getByTestId('contracts-filter-count')).toHaveCount(0);
    await expect.poll(() => api.last('GET', 'contracts')?.query.get('period_from')).toBeNull();
  });

  test('contratos: cadastrar com aprendiz, empresa, turma e Folha Asam ligada', async ({ page, api }) => {
    await page.goto('/contratos');
    await page.getByTestId('new').click();
    const form = page.getByTestId('crud-form');
    await form.getByTestId('save').click();
    await expect(form.getByText('Você deve informar um Aprendiz.')).toBeVisible();
    await expect(form.getByText('Você deve informar uma Empresa.')).toBeVisible();
    await expect(form.getByText('Informe da data de Início')).toBeVisible();
    await form.getByTestId('field-apprentice_id').click();
    await page.getByPlaceholder('Pesquisar...').last().fill('CARLA');
    await page.getByText('CARLA APRENDIZ · carla@aprendiz.test', { exact: true }).last().click();
    await form.getByTestId('field-partner_id').click();
    await page.getByText('EMPRESA PARCEIRA - (12.345.678/0001-90)', { exact: true }).last().click();
    await form.getByTestId('field-classes').click();
    await page.getByText('Turma Manhã 2026 (TM26)', { exact: true }).last().click();
    await page.keyboard.press('Escape');
    await pickDate(page, form.getByTestId('field-started_at'), '01/03/2026');
    await form.getByTestId('save').click();
    await expect(page.getByText('Registro criado.')).toBeVisible();
    expect(api.last('POST', 'contracts')?.body).toEqual({
      apprentice_id: 1, partner_id: 1, classes: ['TM26'], started_at: '2026-03-01', ended_at: null, department: null, payroll: true, note: null,
    });
  });

  test('contratos: férias/suspensão no painel do contrato', async ({ page, api }) => {
    await page.goto('/contratos');
    await page.getByRole('button', { name: 'Férias/Suspensão e crachás' }).first().click();
    const panel = page.getByTestId('contract-vacations');
    await expect(panel.getByTestId('contract-badge')).toBeVisible();
    await expect(panel.getByTestId('contract-badge-v2')).toBeVisible();
    await expect(panel.getByText('Férias de julho')).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Editar' })).toHaveCount(0);
    await panel.getByTestId('vacation-open').click();
    const form = page.getByTestId('vacation-form');
    await form.getByTestId('vacation-add').click();
    await expect(form.getByText('Informe da data de Início')).toBeVisible();
    await expect(form.getByText('Informe da data de Término')).toBeVisible();
    await pickDate(page, form.getByTestId('vacation-started_at'), '15/12/2026');
    await pickDate(page, form.getByTestId('vacation-ended_at'), '20/12/2026');
    await form.getByTestId('vacation-note').fill('Recesso');
    await form.getByTestId('vacation-add').click();
    await expect.poll(() => api.last('POST', 'contracts/1/vacations')?.body).toEqual({ started_at: '2026-12-15', ended_at: '2026-12-20', type: 'vacation', note: 'Recesso' });
  });

  test('contratos: atualizar contratos, rotinas das turmas e importação', async ({ page, api }) => {
    await page.goto('/contratos');
    await page.getByTestId('contracts-sync').click();
    await expect(page.getByTestId('contracts-notice')).toHaveText('Atualização dos contratos concluída: 3 contrato(s) mudaram de situação.');
    expect(api.last('POST', 'contracts/status-sync')).toBeTruthy();

    await page.getByTestId('contracts-tab-import').click();
    await expect(page.getByText(/Limite: 500 linhas\./)).toBeVisible();
    await page.getByTestId('contracts-sync-classes').click();
    await expect(page.getByTestId('contracts-notice')).toHaveText('Situação dos aprendizes atualizada.');
    await page.getByTestId('contracts-sync-continuing').click();
    await expect(page.getByTestId('contracts-notice')).toHaveText('Turma continuada atualizada: 3 matrícula(s) concluída(s).');
    expect(api.last('POST', 'classes/status-sync')).toBeTruthy();

    await page.getByTestId('import-file').setInputFiles({ name: 'contratos.csv', mimeType: 'text/csv', buffer: Buffer.from('CPF;UUID Empresa;CNPJ Empresa;Departamento;Data Inicial;Data Final\n') });
    await page.getByTestId('import-send').click();
    const result = page.getByTestId('import-result');
    await expect(result).toContainText('Reativados');
    await expect(result).toContainText('Linha 3: CPF não encontrado.');
    expect(api.last('POST', 'contracts/import')).toBeTruthy();
  });

  test('turmas: abas do legado, formulário, duplicar, atualizar situação e evoluir', async ({ page, api }) => {
    await page.goto('/turmas');
    await expect(page.getByRole('tab')).toHaveText(['Iniciação ao Mundo do trabalho', 'Formação Continuada', 'Aprendizagem profissional', 'Aprendizes']);
    await expect(page.getByText('Turma Manhã 2026').first()).toBeVisible();
    expect(params(api.last('GET', 'classes'))).toMatchObject({ ended: '1' });
    await page.getByTestId('classes-tab-formation').click();
    await expect.poll(() => params(api.last('GET', 'classes'))).toMatchObject({ ended: '0', continuing_education: '1' });
    await page.getByTestId('classes-tab-fixed').click();
    await expect.poll(() => params(api.last('GET', 'classes'))).toMatchObject({ ended: '0', continuing_education: '0' });
    await expect(page.getByTestId('classes-update-status')).toHaveCount(0);

    await page.getByTestId('new').click();
    const form = page.getByTestId('crud-form');
    await form.getByTestId('field-name').locator('input').fill('CURTA');
    await form.getByTestId('save').click();
    await expect(form.getByText('Você deve informar o nome da turma')).toBeVisible();
    await expect(form.getByText('Você deve informar um Curso.')).toBeVisible();
    await expect(form.getByTestId('field-day_of_week')).toHaveCount(0);
    await form.getByTestId('field-only_with_contract').locator('input').check({ force: true });
    await expect(form.getByTestId('field-day_of_week')).toBeVisible();
    await expect(form.getByTestId('field-ended_at').locator('input')).toBeDisabled();
    await form.getByRole('button', { name: 'Cancelar' }).click();

    await page.getByTestId('classes-tab-initiation').click();
    await page.getByTestId('classes-clone').click();
    await page.getByTestId('class-clone-save').click();
    await expect(page.getByText('Você deve informar ao menos uma turma.')).toBeVisible();
    await page.getByTestId('class-clone').getByRole('button', { name: 'Cancelar' }).click();

    await page.getByTestId('classes-update-status').click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Atualizar' }).click();
    await expect(page.getByTestId('classes-status-pending')).toContainText('DAVI FALTOSO');
    await expect(page.getByTestId('classes-status-pending')).toContainText('02/03/2026');
    await expect(page.getByTestId('classes-notice')).toContainText('1 aprendiz(es) sem atualização');

    await page.getByTestId('classes-evolute').click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Evoluir' }).click();
    await expect(page.getByTestId('classes-notice')).toHaveText('Evolução executada: 2 matrícula(s) concluída(s) e 1 aprendiz(es) evoluído(s).');
    expect(api.last('POST', 'classes/promotions')).toBeTruthy();
  });

  test('turmas: disciplinas, temas e avaliações da turma e currículos', async ({ page, api }) => {
    await page.goto('/turmas');
    await page.getByRole('button', { name: 'Disciplinas, temas e avaliações' }).first().click();
    const panel = page.getByTestId('class-structure');
    await expect(panel.getByTestId('structure-room-9')).toContainText('Turma Manhã 2026 | Comunicação');
    await expect(panel.getByTestId('structure-room-9')).toContainText('PROF. ANA');
    await expect(panel.getByTestId('structure-lessons-table')).toContainText('Oratória');
    await expect(panel.getByTestId('structure-knowledge-table')).toContainText('Prova de português');
    expect(params(api.last('GET', 'knowledge-tests/class-applications'))).toMatchObject({ class_id: '1', scheduled: '0' });

    await panel.getByTestId('structure-workload-9').fill('50');
    await panel.getByTestId('structure-workload-9').blur();
    await expect.poll(() => api.last('PATCH', 'classrooms/9')?.body).toEqual({ workload: 50 });

    await panel.getByTestId('structure-remove-lesson-1').click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Remover' }).click();
    await expect.poll(() => api.last('DELETE', 'classes/1/classrooms/9/lessons/1')).toBeTruthy();
    await page.getByRole('button', { name: 'Voltar' }).click();

    await expect(page.getByTestId('class-structure')).toHaveCount(0);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Extrair Currículos' }).first().click();
    expect((await download).suggestedFilename()).toMatch(/^curriculos-turma-manha-2026-\d{8}-\d{4}\.csv$/);
    await expect(page.getByText('Extração concluída. 1 currículo(s) exportado(s).')).toBeVisible();
  });

  test('turmas: aprendizes próximos de evoluir e testes de personalidade', async ({ page, api }) => {
    await page.goto('/turmas');
    await page.getByTestId('classes-tab-apprentices').click();
    const table = page.getByTestId('classes-evolute-table');
    await expect(table).toContainText('davi faltoso');
    await expect(table).toContainText('Turma Manhã 2026 - (SEGUNDA)');
    await expect(table).toContainText('Turma Tarde 2026 (SEGUNDA)');
    await page.getByTestId('classes-evolute-average').locator('input').fill('90');
    await expect.poll(() => params(api.last('GET', 'classes/promotions/upcoming'))).toMatchObject({ average: '90' });

    await page.getByTestId('classes-personality').click();
    await page.getByTestId('classes-personality-class').click();
    await page.getByText('[1] Turma Manhã 2026', { exact: false }).last().click();
    const download = page.waitForEvent('download');
    await page.getByTestId('classes-personality-zip').click();
    expect((await download).suggestedFilename()).toBe('testes-personalidade-1.zip');
    await expect(page.getByTestId('classes-notice')).toHaveText('Exportação concluída: 1 PDF(s).');
  });

  test('processo seletivo: inscritos, aprovação na etapa e avanço', async ({ page, api }) => {
    await page.goto('/processos-seletivos/1');
    await expect(page.getByTestId('detail-title')).toHaveText('Triagem 2026');
    await expect(page.getByTestId('detail-edit')).toHaveCount(0);
    await expect(page.getByTestId('process-subscribers')).toHaveCount(0);
    await page.getByTestId('manage-applicants').click();
    await expect(page).toHaveURL(new RegExp('processos-seletivos/1/inscricoes'));
    await expect(page.getByText('BEATRIZ CANDIDATA')).toBeVisible();
    await page.getByTestId('view-step-2').getByTestId('view-waiting').click();
    await page.getByTestId('row-approve').first().click();
    await page.getByTestId('decision-confirm').click();
    await expect.poll(() => api.last('POST', 'selection-processes/1/steps/10/approve')?.body).toMatchObject({ enrollments: ['2026-0001'] });
    await page.getByTestId('back-to-overview').click();
    await page.getByTestId('finish-step').click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Finalizar' }).click();
    await expect.poll(() => api.last('POST', 'selection-processes/1/next-step')).toBeTruthy();
  });

  test('processo seletivo: visão geral com situação, período, etapas e vagas por gênero', async ({ page, api }) => {
    api.permissions['apprentices'] = ['view', 'create'];
    Object.assign(api.resources['selection-processes'][0], { unlimited_places: false, offered_places: 20, male_places: 10, female_places: 8, lgbt_places: 2 });
    await page.goto('/processos-seletivos/1');
    await expect(page.getByTestId('process-status')).toHaveText('Em andamento');
    await expect(page.getByTestId('availability')).toContainText('01/01/2026');
    await expect(page.getByTestId('availability')).toContainText('31/12/2026');
    await expect(page.getByTestId('current-step')).toContainText('2ª | Entrevista');
    await expect(page.getByTestId('next-step')).toContainText('3ª | Prova online');
    await expect(page.getByTestId('kpi-total')).toContainText('12');
    await expect(page.getByTestId('kpi-total')).toContainText('8 vagas disponíveis');
    await expect(page.getByTestId('kpi-female')).toContainText('6');
    await expect(page.getByTestId('kpi-lgbt')).toContainText('1');
    await expect(page.getByTestId('admission-process')).toContainText('Admissão padrão');
    await page.getByTestId('step-1').click();
    await expect(page.getByRole('alertdialog')).toContainText('Preencha o cadastro.');
    await page.getByTestId('confirm-accept').click();

    await page.getByTestId('add-applicant').click();
    await page.getByTestId('applicant-cpf').locator('input').fill('111.222.333-44');
    await page.getByTestId('applicant-search').click();
    await page.getByTestId('applicant-new').click();
    const novo = page.getByTestId('applicant-register');
    await expect(novo.getByTestId('applicant-register-save')).toBeDisabled();
    await novo.getByTestId('new-name').locator('input').fill('Nova Candidata');
    await novo.getByTestId('new-email').locator('input').fill('nova@example.test');
    await novo.getByTestId('new-gender').click();
    await page.getByRole('option', { name: 'Feminino' }).click();
    await pickDate(page, novo.getByTestId('new-birthdate'), '10/03/2025');
    await novo.getByTestId('applicant-register-save').click();
    await expect.poll(() => api.last('POST', 'applicants')?.body).toMatchObject({ name: 'Nova Candidata', cpf: '111.222.333-44', gender: 'F', birthdate: '2025-03-10' });
    await expect.poll(() => api.last('POST', 'selection-processes/1/subscribers')?.body).toHaveProperty('applicant_id');
    // Gerenciar inscrições: aguardando na etapa 2, aprovação em lote enviando para a próxima etapa.
    await expect(page.getByTestId('add-applicant-form')).toHaveCount(0);
    await page.getByTestId('manage-applicants').click();
    await page.getByTestId('view-step-2').getByTestId('view-waiting').click();
    await expect.poll(() => api.last('GET', 'selection-processes/1/subscribers')?.query.get('step_result')).toBe('waiting');
    await expect(page.getByTestId('subscriber-2026-0001')).toContainText('BEATRIZ CANDIDATA');
    await page.getByTestId('check-all').check();
    await page.getByTestId('bulk-approve').click();
    await expect(page.getByTestId('decision-dialog')).toContainText('Entrevista');
    await page.getByTestId('decision-confirm').click();
    await expect.poll(() => api.last('POST', 'selection-processes/1/steps/10/approve')?.body).toMatchObject({ enrollments: ['2026-0001'], next_step_id: 11 });
    await page.locator('.ngt-data-row', { has: page.getByTestId('subscriber-2026-0001') }).getByTestId('row-info').click();
    await expect(page.getByTestId('subscriber-profile')).toContainText('beatriz@example.test');
  });

  test('processo de admissão: etapas e inclusão de uma etapa do catálogo', async ({ page, api }) => {
    await page.goto('/processos-de-admissao/1');
    await expect(page.getByTestId('admission-steps')).toContainText('2ª Etapa: Entrevista');
    await page.getByTestId('step-choice').click();
    await page.getByText('Prova online', { exact: true }).last().click();
    await page.getByTestId('add-step').click();
    await expect.poll(() => api.last('POST', 'admission-processes/1/steps')?.body).toMatchObject({ step_id: 3, order: 3 });
    await expect(page.getByTestId('admission-steps')).toContainText('3ª Etapa: Prova online');
  });

  test('processo de admissão: criar e editar etapa com passo e descrição', async ({ page, api }) => {
    await page.goto('/processos-de-admissao/1');
    await page.getByTestId('create-step').click();
    const form = page.getByTestId('step-form');
    await form.getByTestId('step-name').locator('input').fill('Exame admissional');
    await expect(form.getByTestId('step-order').locator('input')).toHaveValue('3');
    await form.getByTestId('step-save').click();
    await expect.poll(() => api.last('POST', 'admission-processes/1/steps')?.body).toMatchObject({ name: 'Exame admissional', order: 3 });
    await expect(page.getByTestId('admission-steps')).toContainText('3ª Etapa: Exame admissional');

    await page.getByTestId('edit-step-2').click();
    await form.getByTestId('step-order').locator('input').fill('5');
    await form.getByTestId('step-save').click();
    await expect.poll(() => api.last('PATCH', 'admission-processes/1/steps/2')?.body).toMatchObject({ name: 'Entrevista', order: 5 });
    await expect(page.getByTestId('admission-steps')).toContainText('5ª Etapa: Entrevista');
  });

  test('processo de admissão novo: exige título, descrição e etapas e envia as etapas na ordem', async ({ page, api }) => {
    await page.goto('/processos-de-admissao');
    await page.getByTestId('new').click();
    const form = page.getByTestId('crud-form');
    await form.getByTestId('save').click();
    await expect(form.getByText('Você deve informar um título.')).toBeVisible();
    await expect(form.getByText('Informe o título da etapa.')).toBeVisible();
    await form.getByTestId('field-name').locator('input').fill('Admissão 2027');
    await form.getByTestId('field-description').getByTestId('rich-text-area').fill('Etapas do ano');
    await form.getByTestId('draft-step-name-0').locator('input').fill('Documentos');
    await form.getByTestId('add-draft-step').click();
    await form.getByTestId('draft-step-name-1').locator('input').fill('Exame');
    await form.getByTestId('save').click();
    await expect.poll(() => api.last('POST', 'admission-processes')?.body).toMatchObject({
      name: 'Admissão 2027', steps: [{ name: 'Documentos', order: 1 }, { name: 'Exame', order: 2 }],
    });
  });

  test('relatório: colunas, filtro de período e planilha', async ({ page }) => {
    await page.goto('/relatorios/1');
    await expect(page.getByTestId('detail-title')).toHaveText('Aprendizes por empresa');
    await expect(page.getByTestId('report-columns').getByText('Empresa')).toBeVisible();
    await expect(page.getByText('Período — de')).toBeVisible();
    await expect(page.getByTestId('export')).toBeEnabled();
  });

  test('turma: overview com painel, cartões e as abas do legado', async ({ page }) => {
    await page.goto('/turmas/1');
    await expect(page.getByTestId('detail-title')).toHaveText('Turma: Turma Manhã 2026 (SEGUNDA)');
    await expect(page.getByTestId('overview-status')).toHaveText('Em Andamento');
    await expect(page.getByTestId('overview-card-subscribers')).toContainText('3');
    await expect(page.getByTestId('overview-card-sheets')).toContainText('7');
    await expect(page.getByText('DAVI FALTOSO')).toBeVisible();
    await expect(page.getByText('555.666.777-88')).toBeVisible();
    // % dos temas é um selo no nome (abre os temas); sem colunas de horário/carga
    await expect(page.getByTestId('subscriber-lessons-5')).toHaveText('50.0%');
    await expect(page.getByRole('columnheader', { name: 'Horário' })).toHaveCount(0);
    await expect(page.getByText('Turma Manhã 2026, Turma Tarde 2025')).toBeVisible();
    await expect(page.getByText('EMPRESA PARCEIRA')).toBeVisible();
    await expect(page.getByTestId('new')).toHaveText(/Matricular Aprendiz/);
    await page.getByTestId('tab-exams').click();
    await expect(page.getByText('Prova de comunicação')).toBeVisible();
    await page.getByTestId('tab-carometro').click();
    await expect(page.getByTestId('carometro-card')).toContainText(/davi faltoso/i);
  });

  test('turma: temas do aprendiz e boletim na página do aprendiz', async ({ page, api }) => {
    await page.goto('/turmas/1');
    await page.getByRole('button', { name: 'Temas' }).first().click();
    await page.getByTestId('lesson-1').uncheck();
    await expect.poll(() => api.last('PUT', 'classes/1/subscribers/5/lessons/1')?.body).toEqual({ activated: false });
    await page.getByRole('dialog').getByText('Voltar', { exact: true }).click();
    await page.getByRole('button', { name: 'Boletim' }).first().click();
    await expect(page).toHaveURL(/\/turmas\/1\/aprendizes\/5\/boletim$/);
    await expect(page.getByTestId('report-card-page')).toContainText('Comunicação');
    await expect(page.getByTestId('card-kpis')).toContainText('75,00%');
  });

  test('turma: listas de presença filtram de hoje em diante e marcam presença', async ({ page, api }) => {
    await page.goto('/turmas/1');
    await page.getByTestId('tab-sheets').click();
    await expect.poll(() => params(api.last('GET', 'attendance-sheets'))['from']).toBeTruthy();
    await page.getByTestId('sheets-all').click();
    await expect(page.getByTestId('sheets-all')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => params(api.last('GET', 'attendance-sheets'))['from']).toBeUndefined();
    await expect(page.getByText('02/03/2026')).toBeVisible();
    await page.getByRole('button', { name: 'Ver Lista', exact: true }).first().click();
    // Presente / Ausente são interruptores do grid-table; o cabeçalho traz o "gravar em todos" nativo
    const davi = page.locator('.ngt-data-row', { has: page.getByTestId('sheet-row-5') });
    await davi.locator('.cdk-column-is_present [role=switch]').click();
    await expect.poll(() => api.last('PATCH', 'attendance-sheets/1/subscribers/5')?.body).toEqual({ present: true });
    // Compareceu sem seleção avisa; com seleção confirma no modal e grava em lote
    await page.getByTestId('sheet-all-present').click();
    await expect(page.getByTestId('sheet-error')).toContainText('selecionar ao menos um aprendiz');
    await page.getByTestId('sheet-select-all').check();
    await page.getByTestId('sheet-all-present').click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Continuar' }).click();
    await expect.poll(() => api.last('PATCH', 'attendance-sheets/1/subscribers')?.body).toMatchObject({ present: true });
    for (const id of ['sheet-pdf', 'sheet-excel', 'sheet-occurrence']) await expect(page.getByTestId(id)).toBeVisible();
    await expect(page.getByTestId('sheet-grid').getByRole('button', { name: /atualização em massa/i }).first()).toBeVisible();
  });

  test('turma: interesses aplica o teste à turma e mostra o resultado', async ({ page, api }) => {
    await page.goto('/turmas/1');
    await page.getByTestId('tab-personality').click();
    await expect(page.getByText('1 / 3')).toBeVisible();
    await page.getByTestId('personality-open-0').click();
    await page.getByTestId('personality-result-btn-1').click();
    await expect(page.getByTestId('personality-result-1')).toContainText('Perfil calmo');
  });

  test('turma: remover um inscrito usa o id do aprendiz', async ({ page, api }) => {
    await page.goto('/turmas/1');
    await page.getByRole('button', { name: 'Excluir' }).first().click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir' }).click();
    await expect.poll(() => api.last('DELETE', 'classes/1/subscribers/5')).toBeTruthy();
  });

  test('formulário: publicar chama a rota da v2', async ({ page, api }) => {
    await page.goto('/formularios');
    await page.getByRole('button', { name: 'Publicar' }).first().click();
    await expect.poll(() => api.last('POST', 'forms/1/publish')).toBeTruthy();
  });

  test('turma: ficha da iniciação salva as notas do aprendiz', async ({ page, api }) => {
    await page.goto('/turmas/1');
    await page.getByTestId('tab-initiation').click();
    await page.getByTestId('grade-5-1').fill('9');
    await page.getByTestId('save-5').click();
    await expect.poll(() => api.last('PATCH', 'classes/1/initiation/5')?.body).toMatchObject({ activities: [{ subject_id: 1, grade: 9 }] });
  });

  test('empresa: aba de documentos', async ({ page }) => {
    await page.goto('/empresas/1');
    await page.getByTestId('tab-documents').click();
    await expect(page.getByText('Contrato social')).toBeVisible();
  });
});

import { expect, test } from './support/fixtures';

/** Boletim e desempenho do aprendiz na turma, e a visão geral da turma. */
test.describe('boletim, desempenho e visão geral da turma', () => {
  test.beforeEach(async ({ loggedIn, api }) => {
    void loggedIn;
    (api.subs['classes/1/subscribers'] as any[]).push({ apprentice: { id: 6, name: 'ELOÁ PONTUAL', cpf: '666.777.888-99', ra: 'RA6', gender: 'F', email: 'eloa@example.test', photo_url: null }, status: 'inProgress', concluded: false, concluded_at: null, lessons: [], contracts: [] });
  });

  test('boletim: indicadores, cartões com avaliações e encontros, e a visão em tabelas', async ({ page }) => {
    await page.goto('/turmas/1/aprendizes/5/boletim');
    await expect(page.getByTestId('card-name')).toHaveText('DAVI FALTOSO');
    await expect(page.getByTestId('card-status')).toHaveText('Em andamento');
    const kpis = page.getByTestId('card-kpis');
    await expect(kpis).toContainText('7,50');
    await expect(kpis).toContainText('75,00%');
    await expect(kpis).toContainText('50,00%');
    await expect(kpis).toContainText('8h');

    const subject = page.getByTestId('subject-9');
    await expect(subject).toContainText('Comunicação');
    await expect(subject).toContainText('Prova de comunicação');
    await expect(subject.locator('td.strong').first()).toHaveText('8,00');
    // a avaliação futura sem nota aparece como travessão, como no legado
    await expect(subject.locator('td.strong').nth(1)).toHaveText('7,00');
    await subject.getByRole('button', { name: /Encontros \(3\)/ }).click();
    await expect(subject).toContainText('Apresentação pessoal');
    await expect(subject).toContainText('Presente');
    await expect(subject).toContainText('Falta');
    await expect(subject).toContainText('Sem registro');
    await expect(page.getByTestId('subject-10')).toContainText('Aprovado');
    await expect(page.getByTestId('card-topics')).toContainText('Comunicação não violenta');

    await page.getByTestId('card-view').getByRole('button', { name: 'Tabelas' }).click();
    await expect(page.getByTestId('table-summary')).toContainText('Informática');
    await expect(page.getByTestId('table-exams')).toContainText('Redação');
    await expect(page.getByTestId('table-sheets')).toContainText('Currículo');
  });

  test('boletim: troca de aprendiz pela lista, volta à turma e baixa o PDF', async ({ page }) => {
    await page.goto('/turmas/1/aprendizes/5/boletim');
    await expect(page.getByTestId('card-previous')).toBeDisabled();
    await page.getByTestId('card-next').click();
    await expect(page).toHaveURL(/\/turmas\/1\/aprendizes\/6\/boletim$/);
    await expect(page.getByTestId('card-name')).toHaveText('ELOÁ PONTUAL');
    await expect(page.getByTestId('card-next')).toBeDisabled();

    const download = page.waitForEvent('download');
    await page.getByTestId('card-pdf').click();
    expect((await download).suggestedFilename()).toBe('boletim-6-turma-1.pdf');

    await page.getByTestId('card-other').click();
    await expect(page).toHaveURL(/\/turmas\/1\/aprendizes\/6\/desempenho$/);
    await page.getByTestId('card-back').click();
    await expect(page).toHaveURL(/\/turmas\/1$/);
  });

  test('desempenho: dados do aprendiz, descrição editável, gráfico e tabelas', async ({ page, api }) => {
    await page.goto('/turmas/1/aprendizes/5/desempenho');
    await expect(page.getByTestId('performance-overall')).toContainText('75,00%');
    const about = page.getByTestId('performance-about');
    await expect(about).toContainText('555.666.777-88');
    await expect(about).toContainText('Rua das Flores, 10, SAO PAULO');
    await expect(about).toContainText('TECNOLOGIA');
    await expect(about).toContainText('Ensino médio completo');
    await expect(page.getByTestId('subject-9')).toContainText('Demonstra bom domínio da comunicação.');

    await page.getByTestId('description-edit').click();
    await page.getByTestId('description-input').fill('Aprendiz dedicado e pontual.');
    await page.getByTestId('description-save').click();
    await expect.poll(() => api.last('PATCH', 'classes/1/subscribers/5')?.body).toEqual({ performance_description: 'Aprendiz dedicado e pontual.' });
    await expect(page.getByTestId('description-text')).toHaveText('Aprendiz dedicado e pontual.');
    await page.getByTestId('description-edit').click();
    await page.getByTestId('description-input').fill('   ');
    await page.getByTestId('description-save').click();
    await expect.poll(() => api.last('PATCH', 'classes/1/subscribers/5')?.body).toEqual({ performance_description: null });

    await page.getByTestId('card-view').getByRole('button', { name: 'Gráfico' }).click();
    await expect(page.getByTestId('view-chart')).toContainText('Informática');
    await expect(page.getByTestId('view-chart').getByRole('img', { name: 'Informática: 40,00%' })).toBeVisible();
    await page.getByTestId('card-view').getByRole('button', { name: 'Tabelas' }).click();
    await expect(page.getByTestId('table-summary')).toContainText('Aprovado');

    const download = page.waitForEvent('download');
    await page.getByTestId('card-pdf').click();
    expect((await download).suggestedFilename()).toBe('desempenho-5-turma-1.pdf');

    await page.getByTestId('card-certificate').click();
    await expect(page.getByRole('dialog')).toContainText('Gerar certificado');
  });

  test('visão geral: status, período, cartões e ações, sem coluna lateral', async ({ page }) => {
    await page.goto('/turmas/1');
    const overview = page.getByTestId('class-overview');
    await expect(page.getByTestId('detail-title')).toContainText('Turma Manhã 2026');
    await expect(page.getByTestId('overview-status')).toBeVisible();
    await expect(page.getByTestId('overview-percent')).toContainText('%');
    for (const id of ['overview-occurrences', 'overview-absences', 'overview-resumes']) await expect(page.getByTestId(id)).toBeVisible();
    // as ações ficam numa barra abaixo dos cartões, na largura da página
    const box = await overview.boundingBox();
    const actions = await page.getByTestId('overview-occurrences').boundingBox();
    expect(actions!.x - box!.x).toBeLessThan(40);
    // atividades socioeducativas: um cartão que abre os educadores no painel lateral
    await page.getByTestId('overview-classrooms').click();
    await expect(page.getByTestId('classrooms-aside')).toBeVisible();
  });

  test('turma só para visualizar: sem Editar e sem ações de escrita', async ({ page, api }) => {
    api.permissions = { ...api.permissions, classes: ['view'] };
    await page.goto('/turmas/1');
    await expect(page.getByTestId('detail-title')).toContainText('Turma Manhã 2026');
    await expect(page.getByTestId('overview-occurrences')).toBeVisible();
    await expect(page.getByTestId('detail-edit')).toHaveCount(0);
    await expect(page.getByTestId('overview-transfer')).toHaveCount(0);
    await expect(page.getByTestId('new')).toHaveCount(0);
    await page.getByTestId('tab-sheets').click();
    await expect(page.getByTestId('sheets-new')).toHaveCount(0);
  });

  test('visão geral: Testes de Personalidade abre a aba Interesses e a aba Carômetro tem esse nome', async ({ page }) => {
    await page.goto('/turmas/1');
    await expect(page.getByTestId('tab-carometro')).toHaveText('Carômetro');
    await page.getByTestId('overview-personality').click();
    await expect(page).toHaveURL(/aba=personality/);
    await expect(page.getByTestId('tab-personality')).toHaveAttribute('aria-pressed', 'true');
  });

});

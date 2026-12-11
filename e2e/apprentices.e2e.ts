import { expect, test } from './support/fixtures';

test.describe('aprendizes na API v2', () => {
  test.beforeEach(async ({ loggedIn }) => { void loggedIn; });

  test('lista vem da v2 com contratos e turmas, e a tabela mostra o rodapé', async ({ page, api }) => {
    await page.goto('/aprendizes');
    await expect(page.getByText('CARLA APRENDIZ')).toBeVisible();
    await expect(page.getByText('Em andamento').first()).toBeVisible();
    // coluna Turmas: o nome da primeira turma, como no legado
    await expect(page.getByText('TURMA 2026', { exact: true })).toBeVisible();
    await expect(page.getByText('Copyright © 2026 ASAM')).toBeVisible();
    const list = api.last('GET', 'apprentices');
    expect(list?.query.get('include')).toBe('contracts,classes');
    expect(list?.query.get('per_page')).toBe('15');
  });

  test('filtro de turma vai como class_id, fica salvo e o Excel baixa os aprendizes do filtro', async ({ page, api }) => {
    await page.goto('/aprendizes');
    await page.getByTestId('apprentices-class').click();
    await page.getByText('Turma Manhã 2026', { exact: true }).last().click();
    await expect.poll(() => api.last('GET', 'apprentices')?.query.get('class_id')).toBe('1');

    const download = page.waitForEvent('download');
    await page.getByTestId('apprentices-xlsx').click();
    expect((await download).suggestedFilename()).toMatch(/aprendizes/);
    expect(api.last('GET', 'apprentices')?.query.get('all')).toBe('1');

    await page.reload();
    await expect.poll(() => api.last('GET', 'apprentices')?.query.get('class_id')).toBe('1');
  });

  test('perfil: contato novo vai em snake_case para apprentices/{id}/contacts', async ({ page, api }) => {
    await page.goto('/aprendizes/1');
    await page.getByRole('tab', { name: 'Contatos' }).click();
    await expect(page.getByRole('grid').getByText('MARIA RESPONSÁVEL')).toBeVisible();
    await expect(page.getByTestId('contact-cards')).toContainText('MARIA RESPONSÁVEL');
    await page.getByTestId('relation-add').click();
    const form = page.getByTestId('relation-form');
    await form.getByTestId('relation-save').click();
    await expect(form.getByTestId('relation-error')).toBeVisible();
    await form.locator('[data-testid=relation-name] input').fill('JOÃO PAI');
    await form.locator('alg-input[name=cell] input').fill('11977776666');
    await form.getByTestId('relation-save').click();
    await expect.poll(() => api.last('POST', 'apprentices/1/contacts')?.body).toMatchObject({ name: 'JOÃO PAI', cell_phone: '11977776666' });
    await expect(page.getByTestId('relation-form')).toHaveCount(0);
    await expect(page.getByTestId('contact-cards')).toContainText('JOÃO PAI');
  });

  test('perfil: atividade complementar sai com a categoria e o aprendiz; contrato mostra os cartões', async ({ page, api }) => {
    await page.goto('/aprendizes/1?aba=contracts');
    await expect(page.getByTestId('contract-cards')).toContainText('EMPRESA PARCEIRA');
    await expect(page.getByTestId('contract-cards')).toContainText('Em andamento');
    await page.getByRole('tab', { name: 'Atividades Complementares' }).click();
    await page.getByTestId('relation-add').click();
    const form = page.getByTestId('relation-form');
    await form.locator('[data-testid=relation-name] input').fill('Curso de Excel');
    await form.locator('[data-testid=relation-issuer] input').fill('SENAC');
    await form.getByTestId('relation-category').click();
    await page.getByText('Informática', { exact: true }).last().click();
    await form.locator('[data-testid=relation-duration] input').fill('40 horas');
    await form.getByTestId('relation-save').click();
    await expect.poll(() => api.last('POST', 'complementary-activities')?.body).toMatchObject({ apprentice_id: '1', name: 'Curso de Excel', issuer: 'SENAC', category: 'TI', duration: '40 horas' });
  });

  test('Ficha completa: dados cadastrais, contatos, escolas, entrevistas da ficha e aprendizado prático', async ({ page, api }) => {
    await page.goto('/aprendizes');
    await expect(page.getByText('CARLA APRENDIZ')).toBeVisible();
    // a ficha abre numa janela de impressão: aqui ela vai para um iframe da própria página
    await page.evaluate(() => {
      const frame = document.createElement('iframe');
      frame.id = 'record';
      document.body.appendChild(frame);
      window.open = () => { const win = frame.contentWindow!; win.print = () => undefined; return win; };
    });
    await page.getByTestId('apprentice-record').first().click();
    const record = page.frameLocator('#record').locator('body');
    await expect(record).toContainText('DADOS CADASTRAIS', { ignoreCase: true });
    await expect(record).toContainText('CARLA APRENDIZ');
    await expect(record).toContainText('MARIA RESPONSÁVEL');
    await expect(record).toContainText('EMPRESA PARCEIRA');
    await expect(record).toContainText('Aprendizado prático', { ignoreCase: true });
    expect(api.last('GET', 'apprentices/1/interviews')?.query.get('show_in_record')).toBe('1');
  });

  test('Pesquisar Dados acha o candidato pelo CPF e troca o e-mail', async ({ page, api }) => {
    await page.goto('/aprendizes');
    await page.getByTestId('apprentices-lookup').click();
    await page.getByTestId('lookup-cpf').fill('00000000000');
    await page.getByTestId('lookup-search').click();
    await expect(page.getByTestId('lookup-message')).toHaveText('O CPF ou e-mail informado não está cadastrado!');
    await page.getByTestId('lookup-cpf').fill('55566677788');
    await page.getByTestId('lookup-search').click();
    await expect(page.getByTestId('lookup-result')).toContainText('MARIA CANDIDATA');
    expect(api.last('GET', 'applicants/search')?.query.get('cpf')).toBe('55566677788');
    await page.getByTestId('lookup-password').fill('curta');
    await page.getByTestId('lookup-update').click();
    await expect(page.getByTestId('lookup-update-message')).toHaveText('A senha deve ter ao menos 8 caracteres.');
    await page.getByTestId('lookup-password').fill('');
    await page.getByTestId('lookup-new-email').fill('maria.nova@example.test');
    await page.getByTestId('lookup-update').click();
    await expect(page.getByTestId('lookup-update-message')).toHaveText('Candidato alterado.');
    expect(api.last('PATCH', 'applicants/31')?.body).toEqual({ email: 'maria.nova@example.test' });
  });

  test('nenhum pedido sai para endereço fixo: tudo usa o environment', async ({ page, api }) => {
    const outside: string[] = [];
    page.on('request', request => { if (/asam\.org\.br/.test(request.url())) outside.push(request.url()); });
    await page.goto('/dashboard');
    await expect.poll(() => api.requests.some(request => request.path === 'apprentices/info')).toBe(true);
    await page.goto('/aprendizes');
    await expect(page.getByText('CARLA APRENDIZ')).toBeVisible();
    expect(outside).toEqual([]);
  });
});

test.describe('tema escuro', () => {
  test.beforeEach(async ({ loggedIn }) => { void loggedIn; });

  test('o menu de tema escolhe claro, escuro ou sistema e lembra a escolha', async ({ page }) => {
    await page.goto('/usuarios');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'light');
    await page.getByTestId('theme-menu').click();
    await page.getByRole('menuitemradio', { name: 'Escuro' }).click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.getByTestId('theme-menu').click();
    await expect(page.getByRole('menuitemradio', { name: 'Escuro' })).toHaveAttribute('aria-checked', 'true');

    // sistema: segue o sistema operacional e muda junto com ele
    await page.getByRole('menuitemradio', { name: 'Sistema' }).click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(html).toHaveAttribute('data-theme', 'dark');
  });
});

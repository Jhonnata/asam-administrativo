import { expect, test } from './support/fixtures';

test.describe('perfis e menu', () => {
  test.beforeEach(async ({ loggedIn }) => { void loggedIn; });

  test('perfis: código, usuários e exclusão só sem usuários', async ({ page, api }) => {
    await page.goto('/perfis');
    await expect(page.locator('h1')).toHaveText('Perfis');
    const admin = page.getByRole('row', { name: /Administrador/ });
    await expect(admin.getByText('ADM', { exact: true })).toBeVisible();
    await expect(admin.getByLabel('Não pode excluir: em uso')).toBeVisible();
    await expect(page.getByTestId('remove-3')).toBeVisible();
    expect(api.last('GET', 'access-profiles')?.query.get('active')).toBe('1');
  });

  test('perfis: cria com código em maiúsculas e não troca o código ao editar', async ({ page, api }) => {
    await page.goto('/perfis');
    await page.getByTestId('new').click();
    const form = page.getByTestId('lookup-form');
    await form.getByLabel('Nome').fill('Secretaria');
    await form.getByLabel(/Código/).fill('sec');
    await form.getByLabel('Descrição').fill('Atendimento');
    await form.getByTestId('save').click();
    await expect(page.getByText('Registro criado.')).toBeVisible();
    expect(api.last('POST', 'access-profiles')?.body).toEqual({ name: 'Secretaria', activated: true, uuid: 'SEC', description: 'Atendimento' });

    await page.getByRole('row', { name: /Financeiro/ }).getByRole('button', { name: 'Editar' }).click();
    await expect(form.getByLabel(/Código/)).toBeDisabled();
    await form.getByLabel('Nome').fill('Financeiro e cobrança');
    await form.getByTestId('save').click();
    await expect(page.getByText('Registro atualizado.')).toBeVisible();
    expect(api.last('PATCH', 'access-profiles/3')?.body).toEqual({ name: 'Financeiro e cobrança', activated: true, description: null });
  });

  test('menu: árvore com tela nova, itens não migrados e links sem módulo', async ({ page }) => {
    await page.goto('/menu');
    const table = page.getByTestId('menu-table');
    await expect(table.getByTestId('menu-row-2')).toContainText('Grupo');
    await expect(table.getByTestId('menu-row-37')).toContainText('Tela nova: /usuarios');
    await expect(table.getByTestId('menu-row-90')).toContainText('Ainda não migrado');
    await expect(table.getByTestId('menu-row-90')).toContainText('Sem módulo');

    await page.getByTestId('menu-search').getByRole('textbox').fill('departa');
    await expect(table.getByTestId('menu-row-10')).toBeVisible();
    await expect(table.getByTestId('menu-row-3')).toBeVisible();
    await expect(table.getByTestId('menu-row-37')).toHaveCount(0);
  });

  test('menu: cria item dentro de um grupo e não exclui grupo com itens', async ({ page, api }) => {
    await page.goto('/menu');
    await page.getByTestId('add-3').click();
    const form = page.getByTestId('menu-item-form');
    await form.getByLabel('Título').fill('Escolaridades');
    await form.getByLabel(/Link/).fill('config/education');
    await form.getByLabel('Ordem').fill('22');
    await form.getByTestId('save').click();
    await expect(page.getByText('Item criado.')).toBeVisible();
    expect(api.last('POST', 'navigation-items')?.body).toEqual({
      title: 'Escolaridades', parent_id: 3, link: 'config/education', module: null, icon: null, tags: null, order: 22, activated: true,
    });

    await page.getByTestId('remove-3').click();
    await expect(page.getByRole('alert')).toContainText('tem itens');
    expect(api.last('DELETE', 'navigation-items/3')).toBeUndefined();
  });
});

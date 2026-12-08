import { expect, test } from './support/fixtures';

test.describe('cadastros auxiliares', () => {
  test.beforeEach(async ({ loggedIn }) => { void loggedIn; });

  test('lista departamentos ativos e filtra inativos e excluídos', async ({ page, api }) => {
    await page.goto('/cadastros/departamentos');
    await expect(page.locator('h1')).toHaveText('Departamentos');
    await expect(page.getByText('PEDAGÓGICO')).toBeVisible();
    await expect(page.getByText('ANTIGO')).toHaveCount(0);
    expect(api.last('GET', 'departments')?.query.get('active')).toBe('1');

    await page.getByRole('button', { name: 'Inativos' }).click();
    await expect(page.getByText('ANTIGO')).toBeVisible();
    expect(api.last('GET', 'departments')?.query.get('active')).toBe('0');

    await page.getByRole('button', { name: 'Excluídos' }).click();
    await expect.poll(() => api.last('GET', 'departments')?.query.get('deleted')).toBe('1');
  });

  test('cria departamento pelo painel lateral', async ({ page, api }) => {
    await page.goto('/cadastros/departamentos');
    await page.getByTestId('new').click();
    const form = page.getByTestId('lookup-form');
    await form.getByLabel('Nome').fill('FINANCEIRO');
    await form.getByTestId('save').click();
    await expect(page.getByText('Registro criado.')).toBeVisible();
    expect(api.last('POST', 'departments')?.body).toEqual({ name: 'FINANCEIRO', activated: true });
    await expect(page.getByText('FINANCEIRO')).toBeVisible();
  });

  test('mostra o erro de validação no campo', async ({ page, api }) => {
    api.overrides.set('POST departments', { status: 422, body: { error: { code: 'VALIDATION_FAILED', message: 'Dados inválidos.', details: { fields: { name: ['Já existe um registro com este nome.'] } } }, request_id: 'x' } });
    await page.goto('/cadastros/departamentos');
    await page.getByTestId('new').click();
    const form = page.getByTestId('lookup-form');
    await form.getByLabel('Nome').fill('PEDAGÓGICO');
    await form.getByTestId('save').click();
    await expect(form.getByText('Já existe um registro com este nome.')).toBeVisible();
    await expect(form.getByRole('alert')).toHaveText('Dados inválidos.');
  });

  test('exclui com confirmação e restaura', async ({ page, api }) => {
    await page.goto('/cadastros/escolaridades');
    const row = page.locator('[role="row"], tr').filter({ hasText: 'Ensino Médio' }).first();
    await row.getByRole('button', { name: 'Excluir' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir' }).click();
    await expect(page.getByText('Registro excluído.')).toBeVisible();
    expect(api.last('DELETE', 'schooling/1')).toBeTruthy();

    await page.getByRole('button', { name: 'Excluídos' }).click();
    await page.locator('[role="row"], tr').filter({ hasText: 'Ensino Médio' }).first().getByRole('button', { name: 'Restaurar' }).click();
    await expect(page.getByText('Registro restaurado.')).toBeVisible();
    expect(api.last('POST', 'schooling/1/restore')).toBeTruthy();
  });

  test('modalidade tem código e descrição', async ({ page, api }) => {
    await page.goto('/cadastros/modalidades');
    await expect(page.getByText('Na sede')).toBeVisible();
    await page.getByTestId('new').click();
    const form = page.getByTestId('lookup-form');
    await form.getByLabel('Nome').fill('Híbrida');
    await form.getByLabel('Código (P, H, EAD)').fill('H');
    await form.getByTestId('save').click();
    await expect.poll(() => api.last('POST', 'modalities')?.body).toEqual({ name: 'Híbrida', activated: true, uuid: 'H', description: null });
  });

  test('só leitura esconde criar, editar e excluir', async ({ page, api }) => {
    api.permissions = { settings: ['view'] };
    await page.goto('/cadastros/profissoes');
    await expect(page.getByText('Instrutor')).toBeVisible();
    await expect(page.getByTestId('new')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Editar' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Excluídos' })).toHaveCount(0);
  });
});

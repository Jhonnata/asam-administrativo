import { expect, test } from './support/fixtures';

test.describe('funcionários', () => {
  test.beforeEach(async ({ loggedIn }) => { void loggedIn; });

  test('lista com departamento e profissão', async ({ page }) => {
    await page.goto('/funcionarios');
    const row = page.locator('[role="row"], tr').filter({ hasText: 'Bruno Coordenação' }).first();
    await expect(row.getByText('PEDAGÓGICO')).toBeVisible();
    await expect(row.getByText('Instrutor')).toBeVisible();
    await expect(page.getByText('Matrícula 002')).toBeVisible();
  });

  test('cria funcionário', async ({ page, api }) => {
    await page.goto('/funcionarios');
    await page.getByTestId('new').click();
    const form = page.getByTestId('employee-form');
    await form.getByLabel('Nome').fill('Elisa Nova');
    await form.getByTestId('field-department').click();
    await page.getByText('ADMINISTRATIVO', { exact: true }).last().click();
    await form.getByTestId('field-designation').click();
    await page.getByText('Analista', { exact: true }).last().click();
    await form.getByTestId('save').click();
    await expect(page.getByText('Funcionário criado.')).toBeVisible();
    expect(api.last('POST', 'employees')?.body).toEqual({ name: 'Elisa Nova', department_id: 2, designation_id: 2, activated: true });
  });

  test('como o legado: Excel/PDF, crachá por linha e situação na chave', async ({ page, api }) => {
    await page.goto('/funcionarios');
    await expect(page.getByTestId('export-xlsx')).toBeVisible();
    await expect(page.getByTestId('export-pdf')).toBeVisible();
    await expect(page.getByTestId('badge-11')).toBeVisible();
    const row = page.locator('[role="row"], tr').filter({ hasText: 'Bruno Coordenação' }).first();
    await row.locator('nifty-toggle-switch').click();
    await expect.poll(() => api.last('PATCH', 'employees/11')?.body).toEqual({ activated: false });
  });

  test('sem permissão de alterar não mostra editar', async ({ page, api }) => {
    api.permissions = { employees: ['view'] };
    await page.goto('/funcionarios');
    await expect(page.getByText('Bruno Coordenação')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Editar' })).toHaveCount(0);
    await expect(page.getByTestId('new')).toHaveCount(0);
  });
});

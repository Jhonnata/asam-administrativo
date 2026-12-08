import { expect, test } from './support/fixtures';

test.describe('login e menu', () => {
  test('entra pela v2 e monta o menu conforme as permissões', async ({ page, api }) => {
    await page.goto('/login');
    await page.getByLabel('E-mail').fill('ana@asam.test');
    await page.getByLabel('Senha').fill('senha-certa1');
    await page.getByRole('button', { name: /entrar/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    expect(api.last('POST', 'auth/login')?.body).toMatchObject({ email: 'ana@asam.test', audience: 'staff' });

    const menu = page.locator('aside nav');
    await expect(menu.getByText('Administrador', { exact: true })).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Usuários', exact: true })).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Funcionários' })).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Permissões de usuários' })).toBeVisible();
    // tela ainda não migrada: aparece desabilitada
    await expect(menu.getByText('Add / Edit')).toBeVisible();
    await expect(menu.locator('[aria-disabled="true"]', { hasText: 'Add / Edit' })).toBeVisible();
  });

  test('senha errada mostra a mensagem da API', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('E-mail').fill('ana@asam.test');
    await page.getByLabel('Senha').fill('errada');
    await page.getByRole('button', { name: /entrar/i }).click();
    await expect(page.getByText('E-mail ou senha inválidos.')).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('sem permissão o módulo some do menu e a rota volta ao painel', async ({ page, api, loggedIn }) => {
    void loggedIn;
    api.permissions = { settings: ['view'] };
    await page.goto('/usuarios');
    await expect(page).toHaveURL(/\/dashboard\?denied=1/);
    const menu = page.locator('aside nav');
    await expect(menu.getByRole('link', { name: 'Departamentos' })).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Usuários', exact: true })).toHaveCount(0);
  });

  test('token vencido é renovado e o pedido repetido', async ({ page, api }) => {
    await page.addInitScript(() => sessionStorage.setItem('asam.session', JSON.stringify({
      accessToken: 'velho', refreshToken: 'refresh-1', expiresAt: Date.now() - 1000,
      user: { id: 1, name: 'Ana Admin', email: 'ana@asam.test', type: 'employee', employee_id: 10, partner_id: null, activated: true, deleted_at: null, legacy_profiles: [{ key: 'ADM', name: 'Administrador' }] },
    })));
    await page.goto('/cadastros/departamentos');
    await expect(page.getByText('PEDAGÓGICO')).toBeVisible();
    expect(api.last('POST', 'auth/refresh')?.body).toEqual({ refresh_token: 'refresh-1' });
    const stored = await page.evaluate(() => JSON.parse(sessionStorage.getItem('asam.session') ?? '{}'));
    expect(stored.accessToken).toBe('access-2');
  });
});

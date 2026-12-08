import { expect, test } from './support/fixtures';

test.describe('usuários', () => {
  test.beforeEach(async ({ loggedIn }) => { void loggedIn; });

  test('lista com perfil e situação, e busca na API', async ({ page, api }) => {
    await page.goto('/usuarios');
    await expect(page.getByText('bruno@asam.test')).toBeVisible();
    await expect(page.getByText('COO', { exact: true })).toBeVisible();
    await expect(page.getByText('carla@asam.test')).toHaveCount(0);
    await page.getByRole('button', { name: 'Todos' }).click();
    await expect(page.getByText('carla@asam.test')).toBeVisible();
    expect(api.last('GET', 'users')?.query.has('active')).toBe(false);
  });

  test('cria usuário com perfil', async ({ page, api }) => {
    await page.goto('/usuarios');
    await page.getByTestId('new').click();
    const form = page.getByTestId('user-form');
    await form.getByLabel('Nome').fill('Diego Novo');
    await form.getByLabel('E-mail').fill('diego@asam.test');
    await form.getByLabel('Senha', { exact: true }).fill('segura123');
    await form.getByLabel('Confirme a senha').fill('segura123');
    await form.getByTestId('field-profile').click();
    await page.getByText('Coordenação (COO)').click();
    await form.getByTestId('save').click();
    await expect(page.getByText('Usuário criado.')).toBeVisible();
    expect(api.last('POST', 'users')?.body).toMatchObject({
      name: 'Diego Novo', email: 'diego@asam.test', password: 'segura123', legacy_profile: 'COO', legacy_flags: ['read'], activated: true,
    });
  });

  test('na própria conta só nome e e-mail', async ({ page }) => {
    await page.goto('/usuarios');
    await page.locator('[role="row"], tr').filter({ hasText: 'ana@asam.test' }).first().getByRole('button', { name: 'Editar' }).click();
    const form = page.getByTestId('user-form');
    await expect(form.getByText('Na própria conta só mudam nome e e-mail.')).toBeVisible();
    await expect(form.getByTestId('field-password')).toHaveCount(0);
    await expect(page.locator('[role="row"], tr').filter({ hasText: 'ana@asam.test' }).first().getByRole('button', { name: 'Excluir' })).toHaveCount(0);
  });

  test('edita sem mandar senha nem perfil quando não mudam', async ({ page, api }) => {
    await page.goto('/usuarios');
    await page.locator('[role="row"], tr').filter({ hasText: 'bruno@asam.test' }).first().getByRole('button', { name: 'Editar' }).click();
    const form = page.getByTestId('user-form');
    await form.getByLabel('Nome').fill('Bruno C.');
    await form.getByTestId('save').click();
    await expect(page.getByText('Usuário atualizado.')).toBeVisible();
    const body = api.last('PATCH', 'users/2')?.body as Record<string, unknown>;
    expect(body).toMatchObject({ name: 'Bruno C.', email: 'bruno@asam.test', activated: true, employee_id: 11 });
    expect(body).not.toHaveProperty('password');
    expect(body).not.toHaveProperty('legacy_profile');
  });

  test('atalho de permissões abre a matriz do usuário', async ({ page }) => {
    await page.goto('/usuarios');
    await page.locator('[role="row"], tr').filter({ hasText: 'bruno@asam.test' }).first().getByRole('button', { name: 'Permissões' }).click();
    await expect(page).toHaveURL(/\/permissoes\?usuario=2/);
    await expect(page.getByTestId('permission-matrix')).toBeVisible();
  });
});

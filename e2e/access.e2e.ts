import { expect, test } from './support/fixtures';

test.describe('permissões e módulos', () => {
  test.beforeEach(async ({ loggedIn }) => { void loggedIn; });

  test('sem usuário escolhido mostra o aviso para selecionar', async ({ page }) => {
    await page.goto('/permissoes');
    await expect(page.getByTestId('permissions-empty')).toContainText('Selecione um usuário');
  });

  test('marca ação e a "view" vem junto; salva o mapa inteiro', async ({ page, api }) => {
    await page.goto('/permissoes');
    await page.getByRole('option', { name: /Bruno Coordenação/ }).click();
    const matrix = page.getByTestId('permission-matrix');
    await expect(matrix.getByTestId('perm-users-view').getByRole('switch')).toBeChecked();
    await expect(page.getByTestId('permission-summary')).toContainText('Acesso a 1 de');

    await matrix.getByTestId('perm-employees-update').click();
    await expect(matrix.getByTestId('perm-employees-update')).toHaveAttribute('aria-pressed', 'true');
    await expect(matrix.getByTestId('perm-employees-view').getByRole('switch')).toBeChecked();
    await expect(page.getByText('2 alteração(ões) por salvar')).toBeVisible();

    await page.getByTestId('save-permissions').click();
    await expect(page.getByText('Permissões salvas: 2 concedida(s), 0 removida(s).')).toBeVisible();
    expect(api.last('PUT', 'users/2/permissions')?.body).toEqual({ permissions: { users: ['view'], employees: ['view', 'update'] } });
  });

  test('desmarcar "view" tira o módulo inteiro', async ({ page }) => {
    await page.goto('/permissoes?usuario=2');
    const matrix = page.getByTestId('permission-matrix');
    /* espera as permissões do usuário carregarem: um clique antes disso é sobrescrito pela carga. */
    await expect(matrix.getByTestId('perm-users-view').getByRole('switch')).toBeChecked();
    await matrix.getByTestId('perm-settings-create').click();
    await expect(matrix.getByTestId('perm-settings-create')).toHaveAttribute('aria-pressed', 'true');
    await matrix.getByTestId('perm-settings-view').getByRole('switch').uncheck();
    await expect(matrix.getByTestId('perm-settings-create')).toHaveAttribute('aria-pressed', 'false');
  });

  test('não concede o que o próprio usuário não tem', async ({ page, api }) => {
    api.permissions = { ...api.permissions, 'access-control': ['view', 'update'] };
    await page.goto('/permissoes?usuario=2');
    const matrix = page.getByTestId('permission-matrix');
    await expect(matrix.getByTestId('perm-reports-export')).toBeDisabled();
    await expect(matrix.getByTestId('perm-users-create')).toBeEnabled();
  });

  test('não altera as próprias permissões', async ({ page }) => {
    await page.goto('/permissoes?usuario=1');
    await expect(page.getByText('Você não pode alterar as próprias permissões.')).toBeVisible();
    await expect(page.getByTestId('perm-users-view').getByRole('switch')).toBeDisabled();
  });

  test('busca de usuários vai para a API', async ({ page, api }) => {
    await page.goto('/permissoes');
    await page.getByTestId('user-search').getByRole('textbox').fill('carla');
    await expect.poll(() => api.last('GET', 'users')?.query.get('q')).toBe('carla');
  });

  test('módulos: lista ações e edita', async ({ page, api }) => {
    await page.goto('/modulos');
    const table = page.getByTestId('modules-table');
    await expect(table.getByText('Controle de acesso')).toBeVisible();
    await expect(table.locator('tr', { hasText: 'Relatórios' }).getByText('Exportar')).toBeVisible();

    await page.getByRole('button', { name: 'Editar Relatórios' }).click();
    const form = page.getByTestId('module-form');
    await expect(form.getByLabel(/Chave/)).toBeDisabled();
    await form.getByLabel('Nome').fill('Relatórios gerenciais');
    await form.getByTestId('save').click();
    await expect(page.getByText('Módulo atualizado.')).toBeVisible();
    expect(api.last('PATCH', 'modules/reports')?.body).toMatchObject({ name: 'Relatórios gerenciais', actions: ['view', 'export'], is_active: true });
  });

  test('módulos: cria com "view" garantida', async ({ page, api }) => {
    await page.goto('/modulos');
    await page.getByTestId('new').click();
    const form = page.getByTestId('module-form');
    await form.getByLabel(/Chave/).fill('frota');
    await form.getByLabel('Nome').fill('Frota');
    await form.getByTestId('save').click();
    await expect(page.getByText(/Módulo criado/)).toBeVisible();
    expect(api.last('POST', 'modules')?.body).toMatchObject({ key: 'frota', name: 'Frota', actions: ['view'] });
  });
});

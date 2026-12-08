import { expect, test } from './support/fixtures';

test.describe('gerenciar arquivos', () => {
  test.beforeEach(async ({ loggedIn }) => { void loggedIn; });

  test('embute o gerenciador do site e mantém Formulários e documentos no menu', async ({ page }) => {
    await page.goto('/arquivos');
    await expect(page.getByTestId('file-manager-frame')).toHaveAttribute('src', 'about:blank#gerenciador');
    await expect(page.getByTestId('file-manager-open')).toBeEnabled();
    const menu = page.locator('aside, nav').first();
    await expect(menu.getByText('Gerenciar Arquivos')).toBeVisible();
    await expect(menu.getByText('Formulários e documentos')).toBeVisible();
  });

  test('avisa quando a API não tem o gerenciador configurado', async ({ page, api }) => {
    api.overrides.set('GET file-manager', { status: 200, body: { data: { configured: false, url: null } } });
    await page.goto('/arquivos');
    await expect(page.getByTestId('file-manager-missing')).toBeVisible();
    await expect(page.getByTestId('file-manager-open')).toBeDisabled();
  });
});

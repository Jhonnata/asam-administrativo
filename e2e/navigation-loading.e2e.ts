import { expect, test } from './support/fixtures';

test.describe('carregamento durante a navegação', () => {
  test.beforeEach(async ({ loggedIn }) => { void loggedIn; });

  test('mostra o indicador enquanto o módulo lazy está carregando', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Visão geral', level: 2 })).toBeVisible();

    await page.route('**/*.js', async route => {
      await new Promise(resolve => setTimeout(resolve, 600));
      await route.continue();
    });

    await page.getByRole('navigation').getByRole('link', { name: 'Usuários', exact: true }).click();
    await expect(page.getByRole('progressbar', { name: 'Carregando página' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Usuários', level: 1 })).toBeVisible();
    await expect(page.getByRole('progressbar', { name: 'Carregando página' })).toHaveCount(0);
  });
});
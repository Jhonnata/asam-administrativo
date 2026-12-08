import { expect, test } from './support/fixtures';

const cssVar = (name: string) => `getComputedStyle(document.documentElement).getPropertyValue('${name}').trim()`;

test.describe('layout e preferências', () => {
  test.beforeEach(async ({ loggedIn }) => { void loggedIn; });

  test('o painel troca a cor do menu, o destaque e o perfil, e salva na conta', async ({ page, api }) => {
    await page.goto('/usuarios');
    await page.getByTestId('layout-settings-open').click();
    const panel = page.getByTestId('layout-settings');
    await expect(panel).toBeVisible();

    await panel.getByTestId('layout-nav-teal').click();
    await expect.poll(() => page.evaluate(cssVar('--color-bar'))).toBe('#1d6b64');
    await expect(panel.getByTestId('layout-nav-teal')).toHaveAttribute('aria-checked', 'true');

    await panel.getByTestId('layout-accent-violet').click();
    await expect.poll(() => page.evaluate(cssVar('--color-unip'))).toBe('#6656b8');

    await expect(page.getByTestId('sidebar-profile')).toBeVisible();
    await panel.getByTestId('layout-show-profile').locator('input').click();
    await expect(page.getByTestId('sidebar-profile')).toHaveCount(0);
    await expect(page.getByTestId('header-logout')).toBeVisible();

    // várias mudanças seguidas viram um PUT com o bloco inteiro
    await expect.poll(() => (api.last('PUT', 'me/preferences/admin-layout')?.body as { value?: Record<string, unknown> })?.value)
      .toMatchObject({ navColor: 'teal', accent: 'violet', showProfile: false });

    await page.reload();
    await expect.poll(() => page.evaluate(cssVar('--color-bar'))).toBe('#1d6b64');
    await expect(page.getByTestId('header-logout')).toBeVisible();

    await page.getByTestId('layout-settings-open').click();
    await page.getByTestId('layout-reset').click();
    await expect.poll(() => page.evaluate(cssVar('--color-bar'))).toBe('#1f344b');
    await expect(page.getByTestId('sidebar-profile')).toBeVisible();
  });

  test('as preferências salvas na conta valem em outro navegador', async ({ page, api }) => {
    api.preferences['admin-layout'] = { navColor: 'wine', width: 'centered', stickyHeader: false, theme: 'dark' };
    await page.goto('/usuarios');
    await expect.poll(() => page.evaluate(cssVar('--color-bar'))).toBe('#6e2a3d');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByTestId('page-main')).toHaveCSS('max-width', '1360px');
    await expect(page.locator('header').first()).not.toHaveClass(/\bsticky\b/);
  });
});

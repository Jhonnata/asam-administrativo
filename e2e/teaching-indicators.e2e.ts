import { expect, test } from './support/fixtures';

test.describe('indicadores de ensino', () => {
  test.beforeEach(async ({ loggedIn }) => { void loggedIn; });

  test('o menu leva à página, que mostra os indicadores e troca o ano', async ({ page, api }) => {
    api.permissions['reports'] = ['view'];
    await page.goto('/dashboard');
    await page.getByRole('navigation').getByRole('link', { name: 'Indicadores de ensino' }).click();
    await expect(page).toHaveURL(/\/indicadores$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Indicadores de ensino' })).toBeVisible();

    const section = page.getByTestId('teaching-indicators');
    const year = new Date().getFullYear();
    await expect.poll(() => api.last('GET', 'reports/teaching-indicators')?.query.get('year')).toBe(String(year));
    await expect(section.getByRole('heading', { name: `${year} comparado a ${year - 1}` })).toBeVisible();
    await expect(section.getByText('Motivos de encerramento')).toBeVisible();
    await expect(section.getByText('Ausências na Iniciação')).toBeVisible();

    // o ano é um alg-select-box; 2025 traz os números do relatório: 562 contratações e 477 encerramentos
    await section.getByTestId('teaching-year').click();
    await page.locator('.alg-select-box-option', { hasText: /^\s*2025\s*$/ }).click();
    await expect.poll(() => api.last('GET', 'reports/teaching-indicators')?.query.get('year')).toBe('2025');
    await expect(section.getByRole('heading', { name: '2025 comparado a 2024' })).toBeVisible();
    await expect(section.getByText('562', { exact: true })).toBeVisible();
    await expect(section.getByText('477', { exact: true })).toBeVisible();

    await section.getByTestId('teaching-months-ended').click();
    await expect(section.getByTestId('teaching-months-ended')).toHaveAttribute('aria-pressed', 'true');
    await expect(section.getByText('Contratos encerrados em cada mês')).toBeVisible();
  });

  test('sem a permissão de relatórios não há item no menu e a página é negada', async ({ page, api }) => {
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Visão geral', level: 2 })).toBeVisible();
    await expect(page.getByRole('navigation').getByRole('link', { name: 'Indicadores de ensino' })).toHaveCount(0);
    await page.goto('/indicadores');
    await expect(page).toHaveURL(/\/dashboard\?denied=1/);
    expect(api.last('GET', 'reports/teaching-indicators')).toBeUndefined();
  });
});

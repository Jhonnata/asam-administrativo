import { expect, test } from '@playwright/test';
import { liveRun, signIn } from './support/live';

/**
 * Site na API real: blocos de ícones (cadastrar, escolher o ícone, remover) e o painel "Ordenar".
 * A ordem NÃO é gravada: os dados do site na homologação são reais.
 *   $env:E2E_LIVE='1'; npx playwright test e2e/live/site.e2e.ts --workers=1
 */
const live = liveRun('site-fixtures.php');

/** O trace gravaria a senha digitada. */
test.use({ trace: 'off', video: 'off', screenshot: 'off' });

test.describe('site, na API real', () => {
  test.skip(process.env['E2E_LIVE'] !== '1', 'defina E2E_LIVE=1 para rodar contra a API local');

  test.afterAll(async () => {
    test.setTimeout(200_000);
    console.log('dados apagados:', JSON.stringify(live.fixtures('destroy')));
  });

  test('cadastra um bloco, abre a ordenação e remove o bloco', async ({ page }) => {
    test.setTimeout(240_000);
    const data = live.fixtures<{ email: string; block: string }>('create');
    const failures = await signIn(page, data.email, live.password);
    await page.goto('/site/blocos');
    await page.getByTestId('new').click();
    const form = page.getByTestId('icon-block-form');
    await form.getByTestId('block-title').locator('input').fill(data.block);
    await form.getByTestId('icon-option').first().click();
    await expect(form.getByTestId('block-icon')).toContainText('icon-');
    await page.screenshot({ path: 'tmp/live/site-block-form.png' });
    await form.getByTestId('block-save').click();
    const row = page.locator('.ngt-data-row', { hasText: data.block });
    await expect(row).toHaveCount(1, { timeout: 40_000 });

    await page.getByTestId('order').click();
    await expect(page.getByTestId('order-item').filter({ hasText: data.block })).toHaveCount(1, { timeout: 40_000 });
    await page.screenshot({ path: 'tmp/live/site-order.png' });
    await page.getByTestId('site-order').getByRole('button', { name: 'Cancelar' }).click();

    await row.getByTestId('row-remove').click();
    await page.getByRole('button', { name: 'Deletar' }).click();
    await expect(row).toHaveCount(0, { timeout: 40_000 });

    await page.goto('/site/sliders');
    await page.getByRole('button', { name: 'Ordenar' }).click();
    await expect(page.getByTestId('site-order')).toBeVisible({ timeout: 40_000 });
    await expect(page.getByTestId('order-save')).toBeVisible();
    expect(failures).toEqual([]);
  });
});

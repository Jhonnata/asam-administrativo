import { expect, test } from '@playwright/test';
import { liveRun, signIn } from './support/live';

/**
 * Relatórios na API real: cadastrar com a definição, ver o SQL, executar pela aba dos cartões e remover.
 *   $env:E2E_LIVE='1'; npx playwright test e2e/live/reports.e2e.ts --workers=1
 */
const live = liveRun('reports-fixtures.php');
const DEFINITION = JSON.stringify({
  from: { table: 'city', alias: 'c' },
  joins: [{ table: 'state', alias: 's', on: 's.id = c.state' }],
  select: { city: 'c.name', uf: 's.abbreviation' },
  columns: { city: 'Cidade', uf: 'UF' },
  where: { name: ['c.name ='] },
  filters: [{ field: 'name', name: 'Nome da cidade', type: 'text' }],
  orderBy: { 'c.name': 'asc' },
});

/** O trace gravaria a senha digitada. */
test.use({ trace: 'off', video: 'off', screenshot: 'off' });

test.describe('relatórios, na API real', () => {
  test.skip(process.env['E2E_LIVE'] !== '1', 'defina E2E_LIVE=1 para rodar contra a API local');

  test.afterAll(async () => {
    test.setTimeout(200_000);
    console.log('dados apagados:', JSON.stringify(live.fixtures('destroy')));
  });

  test('cadastra, valida, mostra o SQL, gera a planilha e remove', async ({ page }) => {
    test.setTimeout(240_000);
    const data = live.fixtures<{ email: string; report: string }>('create');
    const failures = await signIn(page, data.email, live.password);
    await page.goto('/relatorios');
    await page.getByTestId('tab-register').click();
    await page.getByTestId('new').click();
    const editor = page.getByTestId('report-editor');
    await editor.getByTestId('report-name').locator('input').fill(data.report);
    await editor.getByTestId('report-definition').locator('textarea').fill(DEFINITION);
    await editor.getByTestId('report-check').click();
    await expect(editor.getByTestId('report-valid')).toBeVisible({ timeout: 40_000 });
    await editor.getByTestId('report-save').click();
    const row = page.locator('.ngt-data-row', { hasText: data.report });
    await expect(row).toHaveCount(1, { timeout: 40_000 });
    await page.screenshot({ path: 'tmp/live/reports-register.png' });

    await row.getByTestId('row-sql').click();
    await expect(page.getByTestId('report-sql-text')).toContainText('city', { timeout: 40_000 });
    await page.getByRole('dialog').last().getByRole('banner').getByRole('button').first().click();

    await row.getByTestId('row-edit').click();
    await expect(page.getByTestId('report-definition').locator('textarea')).toHaveValue(/"city"/, { timeout: 40_000 });
    await page.getByTestId('report-editor').getByRole('button', { name: 'Cancelar' }).click();

    await page.getByTestId('tab-cards').click();
    await page.getByTestId('report-card').filter({ hasText: data.report }).getByRole('link').click();
    await expect(page.getByTestId('detail-title')).toHaveText(data.report, { timeout: 40_000 });
    const download = page.waitForEvent('download');
    await page.getByTestId('export').click();
    expect((await download).suggestedFilename()).toContain('.xlsx');

    await page.goto('/relatorios');
    await page.getByTestId('tab-register').click();
    await row.getByTestId('row-remove').click();
    await page.getByRole('button', { name: 'Deletar' }).click();
    await expect(row).toHaveCount(0, { timeout: 40_000 });
    expect(failures).toEqual([]);
  });
});

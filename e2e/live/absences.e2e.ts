import { expect, test } from '@playwright/test';
import { liveRun, signIn } from './support/live';

/**
 * Controle de Faltas na API real: filtrar pelo aprendiz, justificar com período, anotar, etiquetar e exportar.
 *   $env:E2E_LIVE='1'; npx playwright test e2e/live/absences.e2e.ts --workers=1
 */
const live = liveRun('absences-fixtures.php');

/** O trace gravaria a senha digitada. */
test.use({ trace: 'off', video: 'off', screenshot: 'off' });

test.describe('controle de faltas, na API real', () => {
  test.skip(process.env['E2E_LIVE'] !== '1', 'defina E2E_LIVE=1 para rodar contra a API local');

  test.afterAll(async () => {
    test.setTimeout(200_000);
    console.log('dados apagados:', JSON.stringify(live.fixtures('destroy')));
  });

  test('justifica, anota e etiqueta uma falta', async ({ page }) => {
    test.setTimeout(240_000);
    const data = live.fixtures<{ email: string; apprentice: string; turma: string }>('create');
    const failures = await signIn(page, data.email, live.password);
    await page.goto('/faltas');
    const grid = page.getByTestId('absences-page');
    await grid.getByTestId('filter-apprentice').locator('input').fill(data.apprentice);
    await page.getByRole('option', { name: new RegExp(data.apprentice) }).click({ timeout: 40_000 });
    const row = page.locator('.ngt-data-row', { hasText: data.apprentice });
    await expect(page.locator('.ngt-data-row')).toHaveCount(1, { timeout: 40_000 });
    await expect(row).toContainText('Ausente');
    await expect(row).toContainText(data.turma);
    await expect(row).toContainText('Aprendiz sem contrato!');

    await row.getByTestId('row-justify').click();
    const form = page.getByTestId('justify-form');
    await form.getByTestId('justify-text').locator('textarea').fill('Atestado médico de teste');
    await form.getByTestId('justify-save').click();
    await expect(row.getByTestId('row-justified')).toHaveText('Atestado médico de teste', { timeout: 40_000 });

    await row.getByTestId('row-note').click();
    await page.getByTestId('note-text').locator('textarea').fill('Entregue na recepção');
    await page.getByTestId('note-save').click();
    await expect(row.getByTestId('row-note-text')).toHaveText('Entregue na recepção', { timeout: 40_000 });

    await row.getByTestId('row-tag').click();
    await page.getByTestId('tag-palette').getByTestId('tag-bg-info').click();
    await expect(row.getByTestId('row-tag')).toHaveAttribute('data-tag', 'bg-info', { timeout: 40_000 });
    await grid.getByTestId('filter-bg-danger').click();
    await expect(page.locator('.ngt-data-row', { hasText: data.apprentice })).toHaveCount(0, { timeout: 40_000 });
    await grid.getByTestId('filter-bg-danger').click();
    await expect(row).toHaveCount(1, { timeout: 40_000 });
    await page.screenshot({ path: 'tmp/live/absences.png' });

    const download = page.waitForEvent('download');
    await grid.getByTestId('export-xlsx').click();
    expect((await download).suggestedFilename()).toContain('controle-de-faltas');
    expect(failures).toEqual([]);
  });
});

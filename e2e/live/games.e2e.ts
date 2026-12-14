import { expect, Page, test } from '@playwright/test';
import { liveRun, signIn } from './support/live';

/**
 * Jogos, quizzes e canvas na API real: trilha e porto de um jogo, e as telas de resultados e de trabalhos.
 *   $env:E2E_LIVE='1'; npx playwright test e2e/live/games.e2e.ts --workers=1
 */
const live = liveRun('games-fixtures.php');

/** O trace gravaria a senha digitada. */
test.use({ trace: 'off', video: 'off', screenshot: 'off' });

test.describe('jogos, quizzes e canvas, na API real', () => {
  test.skip(process.env['E2E_LIVE'] !== '1', 'defina E2E_LIVE=1 para rodar contra a API local');

  test.afterAll(async () => {
    test.setTimeout(200_000);
    console.log('dados apagados:', JSON.stringify(live.fixtures('destroy')));
  });

  /** Cadastra pela lista e devolve a linha. */
  async function register(page: Page, path: string, name: string) {
    await page.goto(path);
    await page.getByTestId('new').click();
    const form = page.getByRole('dialog').last();
    await form.getByLabel(/^Nome/).first().fill(name);
    await form.locator('button[type=submit]').click();
    const row = page.locator('.ngt-data-row', { hasText: name });
    await expect(row).toHaveCount(1, { timeout: 40_000 });
    return row;
  }

  test('monta um jogo com trilha e porto e abre os resultados', async ({ page }) => {
    test.setTimeout(300_000);
    const data = live.fixtures<{ email: string; name: string }>('create');
    const failures = await signIn(page, data.email, live.password);

    const quiz = await register(page, '/academico/quizzes', `${data.name} Quiz`);
    await quiz.getByRole('button', { name: 'Participantes e ranking' }).click();
    await expect(page.getByTestId('detail-title')).toHaveText(`${data.name} Quiz`, { timeout: 40_000 });
    await expect(page.getByText('Ninguém fez este quiz ainda.')).toBeVisible({ timeout: 40_000 });

    const canvas = await register(page, '/academico/canvas', `${data.name} Canvas`);
    await canvas.getByRole('button', { name: 'Trabalhos e ranking' }).click();
    await expect(page.getByText('Nenhum trabalho encontrado.')).toBeVisible({ timeout: 40_000 });

    const game = await register(page, '/academico/jogos', `${data.name} Jogo`);
    await game.getByRole('button', { name: 'Trilhas, portos e ranking' }).click();
    await page.getByTestId('new-route').click();
    await page.getByTestId('route-name').locator('input').fill(`${data.name} Trilha`);
    await page.getByTestId('route-save').click();
    const route = page.getByTestId('route');
    await expect(route).toHaveCount(1, { timeout: 40_000 });

    await page.getByTestId('add-stage').click();
    await page.getByTestId('stage-name').locator('input').fill(`${data.name} Porto`);
    await page.getByTestId('stage-save').click();
    await expect(page.getByTestId('stage')).toHaveCount(1, { timeout: 40_000 });
    await page.screenshot({ path: 'tmp/live/game.png' });

    await page.getByTestId('tab-ranking').click();
    await expect(page.getByText('Ninguém pontuou ainda.')).toBeVisible();
    await page.getByRole('button', { name: 'Trilhas e portos' }).click();
    await page.getByTestId('remove-stage').click();
    await page.getByRole('button', { name: 'Deletar' }).click();
    await expect(page.getByTestId('stage')).toHaveCount(0, { timeout: 40_000 });
    await page.getByTestId('remove-route').click();
    await page.getByRole('button', { name: 'Deletar' }).click();
    await expect(route).toHaveCount(0, { timeout: 40_000 });
    expect(failures).toEqual([]);
  });
});

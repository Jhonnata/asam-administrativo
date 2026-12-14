import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';

/**
 * Selo "Teste" da lista de inscritos (cabe na linha) e o painel com os testes feitos e as respostas abertas, contra a API
 * Laravel local e o banco de homologação. Cria dados descartáveis e apaga tudo no fim.
 *   $env:E2E_LIVE='1'; npx playwright test e2e/live/selection-tests.e2e.ts --workers=1
 */
const API_DIR = process.env['E2E_API_DIR'] ?? 'C:/PROJECTS/asam/api-laravel';
const run = randomBytes(4).toString('hex');
const password = `T-${randomBytes(12).toString('hex')}`;

interface Fixture { email: string; process: string; candidate: string; questions: number; score: number; text: string }

function fixtures<T>(action: 'create' | 'destroy'): T {
  const output = execFileSync('php', ['artisan', 'tinker', resolve(__dirname, 'support/selection-tests-fixtures.php')], {
    cwd: API_DIR, encoding: 'utf8', input: '', timeout: 150_000,
    env: { ...process.env, XDEBUG_MODE: 'off', E2E_ACTION: action, E2E_RUN: run, E2E_PASSWORD: password },
  });
  const line = output.split(/\r?\n/).find(item => item.startsWith('FIXTURE:'));
  if (!line) throw new Error(`Preparação dos dados falhou: ${output.slice(0, 2000)}`);
  return JSON.parse(line.slice('FIXTURE:'.length)) as T;
}

/** O trace gravaria a senha digitada. */
test.use({ trace: 'off', video: 'off', screenshot: 'off' });

test.describe('testes feitos pelo inscrito, na API real', () => {
  test.skip(process.env['E2E_LIVE'] !== '1', 'defina E2E_LIVE=1 para rodar contra a API local');

  test.afterAll(async () => {
    test.setTimeout(200_000);
    console.log('dados apagados:', JSON.stringify(fixtures('destroy')));
  });

  test('o selo cabe na linha e abre só os testes, com a resposta aberta', async ({ page }) => {
    test.setTimeout(240_000);
    const data = fixtures<Fixture>('create');
    const failures: string[] = [];
    page.on('response', response => {
      if (response.url().includes('/api/v2/') && response.status() >= 400) failures.push(`${response.status()} ${response.url().split('/api/v2/')[1]}`);
    });
    page.on('pageerror', error => failures.push(`erro na página: ${error.message}`));
    await page.goto('/login');
    await page.getByLabel('E-mail').fill(data.email);
    await page.getByLabel('Senha').fill(password);
    await page.getByRole('button', { name: /entrar/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 60_000 });
    await page.goto(`/processos-seletivos/${data.process}/inscricoes`);

    const row = page.locator('.ngt-data-row', { hasText: data.candidate });
    const badge = row.getByTestId('row-knowledge');
    await expect(badge).toHaveText(`${data.score}pts`, { timeout: 60_000 });
    const [box, line] = [await badge.boundingBox(), await row.boundingBox()];
    expect(box!.height).toBeLessThanOrEqual(21);
    expect(box!.y + box!.height).toBeLessThan(line!.y + line!.height);
    await row.screenshot({ path: 'tmp/live/selection-tests-row.png' });

    await badge.click();
    const panel = page.getByTestId('subscriber-tests');
    await expect(panel.getByTestId('answer-question')).toHaveCount(data.questions, { timeout: 40_000 });
    await expect(panel.getByTestId('test-result')).toContainText(`${data.score} pts`);
    await expect(panel.getByTestId('answer-text')).toContainText(data.text.split('\n')[0]);
    await expect(panel.getByTestId('answer-text')).toContainText('Segunda linha');
    await expect(panel).not.toContainText('Etapas do processo');
    await expect(panel).not.toContainText('Entrevistas');
    await panel.getByTestId('answer-text').scrollIntoViewIfNeeded();
    await page.screenshot({ path: 'tmp/live/selection-tests-panel.png' });
    // A ficha usa a mesma lista de respostas.
    await panel.getByRole('button', { name: 'Fechar' }).click();
    await row.getByTestId('row-info').click();
    const profile = page.getByTestId('subscriber-profile');
    await profile.getByTestId('profile-answers').click();
    await expect(profile.getByTestId('answer-text')).toContainText('Segunda linha', { timeout: 40_000 });
    expect(failures).toEqual([]);
  });
});

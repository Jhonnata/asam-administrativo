import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { expect, Page, test } from '@playwright/test';

/**
 * Formulários (montar, publicar, enviar, responder e aprovar) contra a API Laravel local e o banco de homologação.
 * Cria uma conta e um aprendiz descartáveis e apaga tudo no fim.
 *   $env:E2E_LIVE='1'; npx playwright test e2e/live/forms.e2e.ts --workers=1
 */
const API_DIR = process.env['E2E_API_DIR'] ?? 'C:/PROJECTS/asam/api-laravel';
const run = randomBytes(4).toString('hex');
const password = `T-${randomBytes(12).toString('hex')}`;

interface Fixture { email: string; form: string; apprentice: string }

function fixtures<T>(action: 'create' | 'answer' | 'destroy'): T {
  const output = execFileSync('php', ['artisan', 'tinker', resolve(__dirname, 'support/forms-fixtures.php')], {
    cwd: API_DIR, encoding: 'utf8', input: '', timeout: 150_000,
    env: { ...process.env, XDEBUG_MODE: 'off', E2E_ACTION: action, E2E_RUN: run, E2E_PASSWORD: password },
  });
  const line = output.split(/\r?\n/).find(item => item.startsWith('FIXTURE:'));
  if (!line) throw new Error(`Preparação dos dados falhou: ${output.slice(0, 2000)}`);
  return JSON.parse(line.slice('FIXTURE:'.length)) as T;
}

/** O trace gravaria a senha digitada. */
test.use({ trace: 'off', video: 'off', screenshot: 'off' });
test.describe.configure({ mode: 'serial', timeout: 150_000 });

test.describe('formulários na API real', () => {
  test.skip(process.env['E2E_LIVE'] !== '1', 'defina E2E_LIVE=1 para rodar contra a API local');

  let page: Page;
  let data: Fixture;
  const failures: string[] = [];

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(200_000);
    data = fixtures<Fixture>('create');
    page = await browser.newPage();
    page.setDefaultTimeout(40_000);
    page.on('response', response => {
      if (response.url().includes('/api/v2/') && response.status() >= 400) failures.push(`${response.status()} ${response.url().split('/api/v2/')[1]}`);
    });
    page.on('pageerror', error => failures.push(`erro na página: ${error.message}`));
    await page.goto('/login');
    await page.getByLabel('E-mail').fill(data.email);
    await page.getByLabel('Senha').fill(password);
    await page.getByRole('button', { name: /entrar/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 60_000 });
    await page.goto('/formularios');
  });

  test.afterAll(async () => {
    test.setTimeout(200_000);
    await page?.close();
    console.log('dados apagados:', JSON.stringify(fixtures('destroy')));
  });

  test.afterEach(async () => { expect.soft(failures.splice(0)).toEqual([]); });

  const row = () => page.locator('.ngt-data-row', { hasText: data.form }).first();

  test('monta um formulário com perguntas e publica', async () => {
    await page.getByRole('button', { name: /novo formulário/i }).click();
    const builder = page.getByTestId('form-builder');
    await builder.getByTestId('form-name').locator('input').fill(data.form);
    await builder.getByText('Exige aprovação da equipe').click();
    await builder.getByTestId('question-label').nth(0).locator('input').fill('Como foi');
    await builder.getByTestId('add-question').click();
    await builder.getByTestId('question-label').nth(1).locator('input').fill('Nota');
    await builder.getByTestId('question-type').nth(1).click();
    await page.getByText('Escala linear', { exact: true }).last().click();
    await builder.getByLabel('Vai de 1 até (2 a 10)').fill('10');
    await builder.getByTestId('add-question').click();
    await builder.getByTestId('question-label').nth(2).locator('input').fill('Turno');
    await builder.getByTestId('question-type').nth(2).click();
    await page.getByText('Escolha única', { exact: true }).last().click();
    await builder.getByTestId('question-options').fill('Manhã\nTarde');
    await page.screenshot({ path: 'tmp/live/form-builder.png' });
    await builder.getByTestId('save').click();
    await expect(row()).toContainText('Rascunho');
    await row().getByRole('button', { name: 'Publicar' }).click();
    await expect(row()).toContainText('Publicado');
  });

  test('envia ao aprendiz, que responde; a equipe vê a resposta e aprova', async () => {
    await row().getByRole('button', { name: 'Enviar' }).click();
    const send = page.getByTestId('form-send');
    await send.getByRole('button', { name: 'Escolher' }).click();
    await send.getByTestId('send-apprentice').locator('input').fill(data.apprentice);
    await page.getByRole('option', { name: new RegExp(data.apprentice) }).click();
    await send.getByTestId('send').click();
    await expect(send.getByTestId('send-result')).toContainText('Enviado para 1');
    await send.getByRole('button', { name: 'Fechar' }).click();

    fixtures('answer');

    await row().getByRole('button', { name: 'Respostas' }).click();
    await page.locator('.ngt-data-row', { hasText: data.apprentice }).getByRole('button', { name: 'Ver resposta' }).click();
    const answer = page.getByTestId('form-answer');
    await expect(answer).toContainText('Aprendi muito.');
    await expect(answer).toContainText('9 de 10');
    await page.screenshot({ path: 'tmp/live/form-answer.png' });
    await answer.getByTestId('approve-answer').click();
    await expect(answer.getByTestId('answer-status')).toContainText('Aprovado');
  });
});

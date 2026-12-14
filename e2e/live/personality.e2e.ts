import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { expect, Page, test } from '@playwright/test';

/**
 * Relatórios de Big Five e MBTI na tela, contra a API Laravel local e o banco de homologação.
 * Cria uma conta, um processo e candidatos descartáveis e apaga tudo no fim.
 *   $env:E2E_LIVE='1'; npx playwright test e2e/live/personality.e2e.ts --workers=1
 */
const API_DIR = process.env['E2E_API_DIR'] ?? 'C:/PROJECTS/asam/api-laravel';
const run = randomBytes(4).toString('hex');
const password = `T-${randomBytes(12).toString('hex')}`;

interface Fixture { email: string; process: string; people: { name: string; number: string }[] }

function fixtures<T>(action: 'create' | 'destroy'): T {
  const output = execFileSync('php', ['artisan', 'tinker', resolve(__dirname, 'support/personality-fixtures.php')], {
    cwd: API_DIR, encoding: 'utf8', input: '', timeout: 150_000,
    env: { ...process.env, XDEBUG_MODE: 'off', E2E_ACTION: action, E2E_RUN: run, E2E_PASSWORD: password },
  });
  const line = output.split(/\r?\n/).find(item => item.startsWith('FIXTURE:'));
  if (!line) throw new Error(`Preparação dos dados falhou: ${output.slice(0, 2000)}`);
  return JSON.parse(line.slice('FIXTURE:'.length)) as T;
}

/** O trace gravaria a senha digitada. */
test.use({ trace: 'off', video: 'off', screenshot: 'off' });
test.describe.configure({ mode: 'serial', timeout: 120_000 });

test.describe('relatórios de personalidade na API real', () => {
  test.skip(process.env['E2E_LIVE'] !== '1', 'defina E2E_LIVE=1 para rodar contra a API local');

  let page: Page;
  let data: Fixture;
  const failures: string[] = [];

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(200_000);
    data = fixtures<Fixture>('create');
    page = await browser.newPage();
    page.setDefaultTimeout(30_000);
    page.on('response', response => {
      if (response.url().includes('/api/v2/') && response.status() >= 400) failures.push(`${response.status()} ${response.url().split('/api/v2/')[1]}`);
    });
    page.on('pageerror', error => failures.push(`erro na página: ${error.message}`));
    await page.goto('/login');
    await page.getByLabel('E-mail').fill(data.email);
    await page.getByLabel('Senha').fill(password);
    await page.getByRole('button', { name: /entrar/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 40_000 });
    await page.goto(`/processos-seletivos/${data.process}/inscricoes`);
  });

  test.afterAll(async () => {
    test.setTimeout(200_000);
    await page?.close();
    console.log('dados apagados:', JSON.stringify(fixtures('destroy')));
  });

  test.afterEach(async () => { expect.soft(failures.splice(0).filter(item => /^5|erro na página/.test(item))).toEqual([]); });

  const row = (text: string) => page.locator('.ngt-data-row', { hasText: text });
  const report = () => page.getByTestId('personality-report').last();
  const close = () => report().getByRole('button', { name: 'Fechar' }).last().click();

  test('o selo do Big Five abre o relatório com gráfico, comparação e perguntas', async () => {
    await row(data.people[0].name).getByTestId('row-personality-BigFive').click();

    await expect(report().getByTestId('big-five-radar')).toBeVisible();
    await expect(report().getByTestId('report-outdated')).toContainText('versão antiga');
    await expect(report().getByText('Média dos candidatos do processo')).toBeVisible();
    for (const factor of ['Openness', 'Conscientiousness', 'Extraversion', 'Agreeableness', 'Neuroticism']) {
      await expect(report().getByTestId(`factor-${factor}`)).toContainText('Média dos candidatos');
    }
    await expect(report().getByTestId('report-strengths').getByRole('listitem').first()).toBeVisible();
    await expect(report().getByTestId('report-questions').getByRole('listitem').first()).toBeVisible();
    await expect(report().getByTestId('report-ai')).toContainText('ainda não disponível');
    await page.screenshot({ path: 'tmp/live/big-five-topo.png' });
    await report().getByTestId('factor-Extraversion').scrollIntoViewIfNeeded();
    await page.screenshot({ path: 'tmp/live/big-five-fatores.png' });
    await report().getByTestId('report-answers').locator('summary').click();
    await expect(report().getByTestId('report-answers').getByRole('listitem')).toHaveCount(27);
    await close();
    await expect(page.getByTestId('personality-report')).toHaveCount(0);
  });

  test('o selo do MBTI abre o tipo, os quatro eixos e a tabela dos 16', async () => {
    await row(data.people[1].name).getByTestId('row-personality-MBTI').click();

    await expect(report().getByTestId('report-title')).toContainText(/[EI][SN][TF][JP] · /);
    await expect(report().getByTestId('mbti-letters').getByRole('listitem')).toHaveCount(4);
    await expect(report().getByTestId('report-outdated')).toHaveCount(0);
    for (const axis of ['EI', 'SN', 'TF', 'JP']) await expect(report().getByTestId(`axis-${axis}`)).toBeVisible();
    await expect(report().getByTestId('mbti-types').locator('[data-testid^="type-"]')).toHaveCount(16);
    await page.screenshot({ path: 'tmp/live/mbti-topo.png' });
    await report().getByTestId('mbti-types').scrollIntoViewIfNeeded();
    await page.screenshot({ path: 'tmp/live/mbti-tipos.png' });
    await close();
  });

  test('a ficha do inscrito não mostra mais os testes de personalidade', async () => {
    await row(data.people[2].name).getByRole('button', { name: 'Ver Informações' }).first().click();
    const profile = page.getByTestId('subscriber-profile');
    await expect(profile).toBeVisible();
    await expect(profile.getByText('Testes de personalidade')).toHaveCount(0);
    await expect(profile.getByTestId('profile-report')).toHaveCount(0);
    await page.keyboard.press('Escape');
  });

  test('cabe no celular e no tema escuro', async () => {
    await page.goto(`/processos-seletivos/${data.process}/inscricoes`);
    await row(data.people[0].name).getByTestId('row-personality-BigFive').click();
    await expect(report().getByTestId('big-five-radar')).toBeVisible();
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.screenshot({ path: 'tmp/live/big-five-escuro.png' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: 'tmp/live/big-five-celular.png' });
    const overflow = await report().evaluate(element => element.scrollWidth - element.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});

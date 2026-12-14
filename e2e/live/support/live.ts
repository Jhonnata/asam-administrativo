import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { expect, Page } from '@playwright/test';

/** Apoio dos testes ao vivo: dados descartáveis pela API local (tinker), login e coleta de falhas. */
const API_DIR = process.env['E2E_API_DIR'] ?? 'C:/PROJECTS/asam/api-laravel';

export function liveRun(script: string) {
  const run = randomBytes(4).toString('hex');
  const password = `T-${randomBytes(12).toString('hex')}`;
  const fixtures = <T>(action: 'create' | 'destroy'): T => {
    const output = execFileSync('php', ['artisan', 'tinker', resolve(__dirname, script)], {
      cwd: API_DIR, encoding: 'utf8', input: '', timeout: 180_000,
      env: { ...process.env, XDEBUG_MODE: 'off', E2E_ACTION: action, E2E_RUN: run, E2E_PASSWORD: password },
    });
    const line = output.split(/\r?\n/).find(item => item.startsWith('FIXTURE:'));
    if (!line) throw new Error(`Preparação dos dados falhou: ${output.slice(0, 2000)}`);
    return JSON.parse(line.slice('FIXTURE:'.length)) as T;
  };
  return { run, password, fixtures };
}

/** Entra com a conta de teste e passa a anotar respostas de erro da API e erros da página. */
export async function signIn(page: Page, email: string, password: string): Promise<string[]> {
  const failures: string[] = [];
  page.on('response', response => {
    if (response.url().includes('/api/v2/') && response.status() >= 400) failures.push(`${response.status()} ${response.request().method()} ${response.url().split('/api/v2/')[1]}`);
  });
  page.on('pageerror', error => failures.push(`erro na página: ${error.message}`));
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(password);
  await page.getByRole('button', { name: /entrar/i }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 60_000 });
  return failures;
}

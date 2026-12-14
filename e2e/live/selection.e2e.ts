import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { expect, Locator, Page, test } from '@playwright/test';
import { pickDate } from '../support/fixtures';

/**
 * Cada ação do módulo Processo seletivo, na tela, contra a API Laravel local e o banco de homologação.
 * Cria uma conta e candidatos descartáveis (e-mails @example.test), faz o ciclo inteiro e apaga tudo no fim.
 * A API deve estar rodando com `MAIL_MAILER=log QUEUE_CONNECTION=sync`, para nenhum e-mail sair.
 *   $env:E2E_LIVE='1'; npx playwright test e2e/live/selection.e2e.ts --workers=1
 */
const API_DIR = process.env['E2E_API_DIR'] ?? 'C:/PROJECTS/asam/api-laravel';
const run = randomBytes(4).toString('hex');
const password = `T-${randomBytes(12).toString('hex')}`;
const mark = `E2E-${run}`;
const processName = `${mark} Triagem`;
const stepOne = `${mark} Conversa`;
const stepTwo = `${mark} Final`;

interface Person { name: string; cpf: string; email: string; gender: string }
interface Fixture { email: string; applicants: Person[]; newCpf: string }

function fixtures<T>(action: 'create' | 'start' | 'destroy'): T {
  const output = execFileSync('php', ['artisan', 'tinker', resolve(__dirname, 'support/selection-fixtures.php')], {
    cwd: API_DIR, encoding: 'utf8', input: '', timeout: 150_000,
    env: { ...process.env, XDEBUG_MODE: 'off', E2E_ACTION: action, E2E_RUN: run, E2E_PASSWORD: password },
  });
  const line = output.split(/\r?\n/).find(item => item.startsWith('FIXTURE:'));
  if (!line) throw new Error(`Preparação dos dados falhou: ${output.slice(0, 2000)}`);
  return JSON.parse(line.slice('FIXTURE:'.length)) as T;
}

/** O trace gravaria a senha digitada. */
test.use({ trace: 'off', video: 'off', screenshot: 'off' });
test.describe.configure({ mode: 'serial', timeout: 180_000 });

test.describe('processo seletivo na API real', () => {
  test.skip(process.env['E2E_LIVE'] !== '1', 'defina E2E_LIVE=1 para rodar contra a API local');

  let page: Page;
  let data: Fixture;
  let processUrl = '';
  const failures: string[] = [];
  const numbers: Record<string, string> = {};

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(200_000);
    data = fixtures<Fixture>('create');
    page = await browser.newPage({ acceptDownloads: true });
    page.setDefaultTimeout(30_000);
    page.on('response', response => {
      if (response.url().includes('/api/v2/') && response.status() >= 400) failures.push(`${response.status()} ${response.request().method()} ${response.url().split('/api/v2/')[1]}`);
    });
    page.on('pageerror', error => failures.push(`erro na página: ${error.message}`));
    await page.goto('/login');
    await page.getByLabel('E-mail').fill(data.email);
    await page.getByLabel('Senha').fill(password);
    await page.getByRole('button', { name: /entrar/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 40_000 });
  });

  test.afterAll(async () => {
    test.setTimeout(200_000);
    await page?.close();
    console.log('dados apagados:', JSON.stringify(fixtures('destroy')));
  });

  test.afterEach(async ({}, info) => {
    if (info.status !== info.expectedStatus) await page.screenshot({ path: `tmp/live/${info.title.replace(/\W+/g, '-').slice(0, 60)}.png` });
    const found = failures.splice(0);
    if (found.length) console.log(`[${info.title}] respostas com erro:\n  ${found.join('\n  ')}`);
    expect.soft(found.filter(item => /^5|erro na página/.test(item)), 'sem erro do servidor nem da página').toEqual([]);
  });

  /* ---------- apoio ---------- */

  const aside = (testid: string) => page.getByTestId(testid);
  const input = (scope: Locator | Page, testid: string) => scope.getByTestId(testid).locator('input').first();
  const accept = () => page.getByTestId('confirm-accept').click();
  const row = (text: string) => page.locator('.ngt-data-row', { hasText: text });
  const search = (text: string) => page.getByRole('textbox', { name: 'Pesquisar na tabela' }).last().fill(text);
  const notice = (pattern: RegExp) => expect(page.getByTestId('subscribers-notice')).toContainText(pattern);

  async function pick(select: Locator, option: string | RegExp): Promise<void> {
    await select.click();
    await page.getByRole('option', { name: option }).first().click();
  }

  /** Espera a gravação que a ação dispara e confere que a API aceitou. */
  async function saving(method: string, path: RegExp, action: () => Promise<unknown>): Promise<void> {
    const answer = page.waitForResponse(response => response.request().method() === method && path.test(response.url()), { timeout: 40_000 });
    await action();
    const response = await answer;
    expect(response.ok(), `${method} ${response.url()} → ${response.status()} ${response.ok() ? '' : await response.text()}`).toBe(true);
  }

  const day = (offset: number) => {
    const date = new Date(Date.now() + offset * 86_400_000);
    return date.toLocaleDateString('pt-BR');
  };

  async function subscribers(view?: { step: number; kind: 'waiting' | 'approved' }): Promise<void> {
    await page.goto(`${processUrl}/inscricoes`);
    await expect(page.getByTestId('process-subscribers')).toBeVisible({ timeout: 40_000 });
    if (view) await page.getByTestId(`view-step-${view.step}`).getByTestId(`view-${view.kind}`).click();
  }

  /** Excel baixa um arquivo; o PDF abre a impressão do navegador com a página montada num quadro oculto. */
  async function exports(prefix: string, expected: string): Promise<void> {
    const download = page.waitForEvent('download');
    await page.getByTestId(`${prefix}-xlsx`).click();
    expect((await download).suggestedFilename()).toMatch(/.xlsx$/);
    await page.getByTestId(`${prefix}-pdf`).click();
    await expect(page.frameLocator('iframe[aria-hidden="true"]').last().locator('body')).toContainText(expected);
  }

  const subscriber = (name: string) => page.locator('.ngt-data-row', { has: page.getByTestId(`subscriber-${numbers[name]}`) });

  /* ---------- localizações ---------- */

  test('localizações: criar, buscar, editar e excluir', async () => {
    await page.goto('/processos-seletivos/localizacoes');
    await page.getByTestId('new').click();
    const form = page.getByTestId('crud-form');
    await input(form, 'field-name').fill(`${mark} Bairro`);
    await input(form, 'field-region').fill('zona e2e');
    await input(form, 'field-initial_cep').fill('01000000');
    await input(form, 'field-final_cep').fill('01999999');
    await saving('POST', /selection-processes\/regions/, () => form.getByTestId('save').click());
    await search(mark);
    await expect(row(`${mark} Bairro`)).toContainText('ZONA-E2E');

    await row(`${mark} Bairro`).getByRole('button', { name: 'Editar' }).click();
    await input(form, 'field-name').fill(`${mark} Bairro Novo`);
    await saving('PATCH', /selection-processes\/regions\//, () => form.getByTestId('save').click());
    await expect(row(`${mark} Bairro Novo`)).toBeVisible();

    await row(`${mark} Bairro Novo`).getByRole('button', { name: 'Excluir' }).click();
    await saving('DELETE', /selection-processes\/regions\//, accept);
    await expect(row(`${mark} Bairro Novo`)).toHaveCount(0);
  });

  /* ---------- cadastro do processo ---------- */

  test('cadastro: o assistente valida, cria a admissão e grava o processo', async () => {
    await page.goto('/processos-seletivos/lista');
    await page.getByTestId('new').click();
    const form = aside('selection-process-form');
    await form.getByTestId('next').click();
    await expect(form.getByText('Informe um título de 3 a 100 caracteres.')).toBeVisible();
    await input(form, 'field-name').fill(processName);
    await form.getByTestId('field-description').getByTestId('rich-text-area').fill('Processo criado pelo teste automático.');
    await form.getByTestId('next').click();

    await pickDate(page, form.getByTestId('field-started_at'), day(-1));
    await pickDate(page, form.getByTestId('field-ended_at'), day(30));
    await input(form, 'field-birth_year').fill('2008');
    await input(form, 'field-female_places').fill('5');
    await input(form, 'field-male_places').fill('5');
    await input(form, 'field-lgbt_places').fill('1');
    await expect(input(form, 'field-offered_places')).toHaveValue('11');
    await form.getByTestId('next').click();

    await form.getByTestId('new-admission').click();
    await input(page, 'admission-name').fill(`${mark} Admissão`);
    await input(page, 'admission-step-0').fill(stepOne);
    await page.getByTestId('admission-add-step').click();
    await input(page, 'admission-step-1').fill(stepTwo);
    await saving('POST', /admission-processes$/, () => page.getByTestId('admission-save').click());
    await expect(form.getByTestId('admission-preview')).toContainText(stepTwo);
    await form.getByTestId('next').click();

    for (const field of ['field-signup_text', 'field-approval_text_male', 'field-approval_text_female']) {
      await form.getByTestId(field).getByTestId('rich-text-area').fill('Texto do teste automático.');
    }
    await saving('POST', /\/selection-processes$/, () => form.getByTestId('save').click());
    await expect(form).toHaveCount(0);
    await search(processName);
    await expect(row(processName)).toContainText('2008');
  });

  test('lista: buscar, filtrar, editar na linha, editar no painel e exportar', async () => {
    await page.goto('/processos-seletivos/lista');
    await search(processName);
    await expect(row(processName)).toBeVisible();

    await row(processName).getByRole('button', { name: 'Editar' }).click();
    const form = aside('selection-process-form');
    await expect(input(form, 'field-name')).toHaveValue(processName);
    await form.getByTestId('tab-availability').click();
    await input(form, 'field-length').fill('2 anos');
    await saving('PATCH', /selection-processes\/[0-9a-f-]+$/, () => form.getByTestId('save').click());
    await expect(form).toHaveCount(0);

    await pick(page.getByTestId('filter-shift'), 'Noturno');
    await expect(row(processName)).toHaveCount(0);
    await pick(page.getByTestId('filter-shift'), 'Diurno');
    await expect(row(processName)).toBeVisible();

    await exports('export', processName);
  });

  test('lista: excluir e restaurar', async () => {
    await page.goto('/processos-seletivos/lista');
    await search(processName);
    await row(processName).getByRole('button', { name: 'Excluir' }).click();
    await saving('DELETE', /selection-processes\/[0-9a-f-]+$/, accept);
    await expect(row(processName)).toHaveCount(0);
    await page.getByRole('button', { name: /Excluídos/ }).first().click();
    await saving('POST', /restore$/, () => row(processName).getByRole('button', { name: 'Restaurar' }).click());
  });

  test('em andamento: o processo aparece, desativa, ativa, edita e abre', async () => {
    fixtures('start');
    await page.goto('/processos-seletivos');
    await search(processName);
    await expect(row(processName)).toBeVisible();
    const toggle = row(processName).getByTestId('process-active').locator('label').first();
    await saving('PATCH', /selection-processes\/[0-9a-f-]+$/, () => toggle.click());
    await saving('PATCH', /selection-processes\/[0-9a-f-]+$/, () => toggle.click());

    await row(processName).getByTestId('process-edit').click();
    await expect(input(aside('selection-process-form'), 'field-name')).toHaveValue(processName);
    await aside('selection-process-form').getByRole('button', { name: 'Cancelar' }).click();

    await row(processName).getByTestId('process-open').click();
    await expect(page.getByTestId('detail-title')).toHaveText(processName);
    processUrl = new URL(page.url()).pathname;
  });

  /* ---------- visão geral ---------- */

  test('visão geral: situação, etapas, testes da etapa e atalhos', async () => {
    await page.goto(processUrl);
    await expect(page.getByTestId('availability')).toContainText(day(-1));
    await expect(page.getByTestId('current-step')).toContainText(stepOne);
    await expect(page.getByTestId('next-step')).toContainText(stepTwo);
    await expect(page.getByTestId('kpi-total')).toContainText('0');
    await page.getByTestId('step-1').click();
    await expect(page.getByRole('alertdialog')).toContainText(stepOne);
    await accept();

    for (const [kind, label] of [['knowledge', 'Teste:'], ['personality', 'Personalidade:']]) {
      await page.getByTestId(`link-${kind}-1`).click();
      await page.getByTestId('link-test-select').click();
      await page.locator('input[type="checkbox"]:visible').first().click();
      await page.getByText(/^Add (avaliação|personalidade) ·/).click();
      await saving('POST', new RegExp(`${kind}-tests$`), () => page.getByTestId('link-test-save').click());
      await expect(page.getByTestId('step-tests-1')).toContainText(label);
    }
    await page.getByTestId('step-tests-1').getByRole('button', { name: /^Remover/ }).first().click();
    await saving('DELETE', /-tests\//, accept);
    await expect(page.getByTestId('step-tests-1')).not.toContainText('Teste:');

    await page.getByTestId('open-agenda').click();
    await expect(page).toHaveURL(/agenda/);
    await page.goto(processUrl);
    await page.getByTestId('back').click();
    await expect(page).toHaveURL(/processos-seletivos\/lista/);
  });

  test('visão geral: inscreve pelo CPF e pelo e-mail e cadastra um candidato novo', async () => {
    await page.goto(processUrl);
    for (const [index, person] of data.applicants.entries()) {
      await page.getByTestId('add-applicant').click();
      if (index === 1) await input(page, 'applicant-email').fill(person.email);
      else await input(page, 'applicant-cpf').fill(person.cpf);
      await page.getByTestId('applicant-search').click();
      await expect(page.getByTestId('add-applicant-form')).toContainText(person.name);
      await saving('POST', /\/subscribers$/, () => page.getByTestId('applicant-enroll').click());
      await expect(page.getByTestId('add-applicant-form')).toHaveCount(0);
    }

    await page.getByTestId('add-applicant').click();
    await page.getByLabel('Ignorar período e ano de nascimento').check();
    await input(page, 'applicant-cpf').fill(data.newCpf);
    await page.getByTestId('applicant-search').click();
    await page.getByTestId('applicant-new').click();
    const form = page.getByTestId('applicant-register');
    await input(form, 'new-name').fill(`${mark} DAVI`);
    await input(form, 'new-email').fill(`e2e.${run}.davi@example.test`);
    await pick(form.getByTestId('new-gender'), 'Masculino');
    await pickDate(page, form.getByTestId('new-birthdate'), day(-400));
    await saving('POST', /\/subscribers$/, () => form.getByTestId('applicant-register-save').click());
    await expect(page.getByTestId('kpi-total')).toContainText('4');
  });

  test('lista de processos: "Encontrar cadastro" mostra a inscrição e muda o acesso', async () => {
    await page.goto('/processos-seletivos/lista');
    await page.getByRole('button', { name: 'Encontrar cadastro' }).click();
    const panel = page.getByTestId('find-applicant');
    await input(panel, 'search-email').fill(data.applicants[0].email);
    await panel.getByTestId('search').click();
    await expect(panel).toContainText(processName);
    await input(panel, 'edit-password').fill(password);
    await saving('PATCH', /applicants\//, () => panel.getByTestId('edit-save').click());
    await input(panel, 'search-email').fill(`ninguem.${run}@example.test`);
    await panel.getByTestId('search').click();
    await expect(panel.getByTestId('not-found')).toBeVisible();
  });

  /* ---------- inscritos ---------- */

  test('inscritos: visões, ordenação, busca, ficha, cadastro e exportação', async () => {
    await subscribers();
    await expect(page.getByRole('button', { name: 'Expandir menu' }).first()).toBeVisible();
    await expect(page.getByTestId('view-all-todos')).toContainText('(4)');
    await expect(page.locator('.ngt-data-row')).toHaveCount(4);
    for (const item of await page.locator('.ngt-data-row [data-testid^="subscriber-"]').all()) {
      const name = ((await item.getByTestId('row-name').textContent()) ?? '').trim().split(' ').pop()!;
      numbers[name] = (await item.getAttribute('data-testid'))!.replace('subscriber-', '');
    }
    expect(Object.keys(numbers).sort()).toEqual(['ANA', 'BRUNO', 'CARLA', 'DAVI']);

    for (const column of ['Candidato', 'CPF', 'Sexo', 'Nasc.', 'Inscrição']) {
      for (let click = 0; click < 2; click++) {
        await saving('GET', /\/subscribers\?.*sort=/, () => page.getByRole('columnheader', { name: column }).first().click());
        await expect(page.locator('.ngt-data-row')).toHaveCount(4);
      }
    }
    await search('BRUNO');
    await expect(page.locator('.ngt-data-row')).toHaveCount(1);
    await search('');
    await expect(page.locator('.ngt-data-row')).toHaveCount(4);

    await page.getByTestId('view-all-F').click();
    await expect(page.locator('.ngt-data-row')).toHaveCount(2);
    await page.getByTestId('view-all-M').click();
    await expect(page.locator('.ngt-data-row')).toHaveCount(2);
    await page.getByTestId('view-all-todos').click();
    await pick(page.getByTestId('subscribers-scope'), 'Selecionados no processo');
    await expect(page.locator('.ngt-data-row')).toHaveCount(0);
    await pick(page.getByTestId('subscribers-scope'), 'Todos');
    await expect(page.locator('.ngt-data-row')).toHaveCount(4);

    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await subscriber('ANA').getByTestId('copy-value').last().click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(numbers['ANA']);

    await subscriber('ANA').getByTestId('row-view').click();
    await expect(page.getByTestId('person-panel')).toContainText(data.applicants[0].email);
    await page.getByRole('dialog').last().getByRole('banner').getByRole('button').first().click();
    await expect(page.getByTestId('person-panel')).toHaveCount(0);

    await subscriber('ANA').getByTestId('row-info').click();
    const profile = page.getByTestId('subscriber-profile');
    await expect(profile).toContainText(numbers['ANA']);
    await profile.getByTestId('profile-person').click();
    await expect(profile.getByTestId('applicant-details')).toBeVisible();
    await profile.getByRole('button', { name: 'Fechar', exact: true }).click();

    await exports('subscribers', numbers['ANA']);
  });

  /** Preenche o painel de entrevista aberto e grava. */
  async function interview(message: string): Promise<void> {
    const form = page.getByTestId('interview-form');
    await pick(form.getByTestId('field-type'), /presencial/i);
    await pickDate(page, form.getByTestId('field-attendance_date-date'), day(3));
    await form.getByTestId('field-description').getByTestId('rich-text-area').fill(message);
    await saving('POST', /\/interviews$/, () => form.getByTestId('save').click());
    await expect(form).toHaveCount(0);
  }

  test('etapa 1: agenda entrevista de um e de vários e mostra as entrevistas da etapa', async () => {
    await subscribers({ step: 1, kind: 'waiting' });
    await expect(page.locator('.ngt-data-row')).toHaveCount(4);
    await subscriber('ANA').getByTestId('row-schedule').click();
    await interview('Entrevista individual.');
    await expect(subscriber('ANA').getByTestId('row-interviews-open')).toBeVisible();

    await subscriber('BRUNO').getByTestId('check-row').check();
    await subscriber('DAVI').getByTestId('check-row').check();
    await page.getByTestId('bulk-schedule').click();
    await interview('Entrevista em grupo.');
    await expect(subscriber('BRUNO').getByTestId('row-interviews-open')).toBeVisible();

    await subscriber('ANA').getByTestId('row-interviews-open').click();
    const panel = page.getByTestId('interviews-panel');
    await expect(panel.getByTestId('interview-item')).toHaveCount(1);
    await expect(panel.getByTestId('interview-activities')).toContainText(/entrevista/i);
  });

  test('etapa 1: reprova, aprova um enviando para a próxima e aprova em lote', async () => {
    await subscribers({ step: 1, kind: 'waiting' });
    await subscriber('CARLA').getByTestId('row-disapprove').click();
    await page.getByTestId('decision-note').locator('textarea').fill('Não compareceu.');
    await saving('POST', /\/disapprove$/, () => page.getByTestId('decision-confirm').click());
    await notice(/não selecionada/);

    await subscriber('ANA').getByTestId('row-approve').click();
    await expect(page.getByText(`Enviar para a próxima etapa: ${stepTwo}`)).toBeVisible();
    await saving('POST', /\/approve$/, () => page.getByTestId('decision-confirm').click());
    await notice(/1 inscrição aprovada/);

    await subscriber('BRUNO').getByTestId('check-row').check();
    await subscriber('DAVI').getByTestId('check-row').check();
    await page.getByTestId('bulk-approve').click();
    await page.getByTestId('decision-next').locator('label').first().click();
    await saving('POST', /\/approve$/, () => page.getByTestId('decision-confirm').click());
    await notice(/2 inscrições aprovadas/);
    await expect(page.getByTestId('view-step-1').getByTestId('view-approved')).toContainText(/[(]3 ?[)]/);
  });

  test('etapa 1, selecionados: envia para a próxima (um e em lote) e volta uma etapa', async () => {
    await subscribers({ step: 1, kind: 'approved' });
    await expect(page.locator('.ngt-data-row')).toHaveCount(3);
    await subscriber('BRUNO').getByTestId('row-next').click();
    await saving('POST', /\/add$/, accept);
    await notice(/próxima etapa/);

    await subscriber('DAVI').getByTestId('check-row').check();
    await page.getByTestId('bulk-next').click();
    await saving('POST', /\/add$/, accept);
    await notice(/próxima etapa/);

    await subscriber('DAVI').getByTestId('row-previous').click();
    await saving('POST', /\/previous$/, () => page.getByRole('alertdialog').getByRole('button', { name: 'Voltar etapa' }).click());
    await notice(/voltou para a etapa/);
    await expect(page.getByTestId('view-step-2').getByTestId('view-waiting')).toContainText(/[(]2 ?[)]/);
  });

  test('ficha do inscrito: agendar, aprovar e não selecionar', async () => {
    await subscribers({ step: 1, kind: 'waiting' });
    await subscriber('DAVI').getByTestId('row-name').click();
    const profile = page.getByTestId('subscriber-profile');
    await profile.getByTestId('profile-step-1').getByTestId('profile-disapprove').click();
    await saving('POST', /\/disapprove$/, () => page.getByTestId('decision-confirm').click());
    await expect(profile).toContainText('Não selecionado');
    await profile.getByTestId('profile-step-1').getByTestId('profile-approve').click();
    await page.getByTestId('decision-next').locator('label').first().click();
    await saving('POST', /\/approve$/, () => page.getByTestId('decision-confirm').click());
    await expect(profile.getByTestId('profile-step-1')).toContainText('Selecionado por');
  });

  test('visão geral: finaliza a etapa atual', async () => {
    await page.goto(processUrl);
    await page.getByTestId('finish-step').click();
    await saving('POST', /next-step$/, () => page.getByRole('alertdialog').getByRole('button', { name: 'Finalizar' }).click());
    await expect(page.getByTestId('current-step')).toContainText(stepTwo);
  });

  test('última etapa: aprova, cria o aprendiz e abre o cadastro dele', async () => {
    await subscribers({ step: 2, kind: 'waiting' });
    await subscriber('ANA').getByTestId('row-approve').click();
    await saving('POST', /\/approve$/, () => page.getByTestId('decision-confirm').click());
    await page.getByTestId('view-step-2').getByTestId('view-approved').click();
    await subscriber('ANA').getByTestId('row-apprentice').click();
    await saving('POST', /\/apprentice$/, () => page.getByRole('alertdialog').getByRole('button', { name: 'Criar aprendiz' }).click());
    await notice(/Aprendiz criado|já tinha cadastro/);
    await subscriber('ANA').getByTestId('row-apprentice-view').click();
    await expect(page).toHaveURL(/\/aprendizes\//);
  });

  test('visão geral: finaliza o processo e nada mais pode ser decidido', async () => {
    await page.goto(processUrl);
    await page.getByTestId('finish-step').click();
    await saving('POST', /next-step$/, () => page.getByRole('alertdialog').getByRole('button', { name: 'Finalizar' }).click());
    await page.getByTestId('finish-process').click();
    await saving('POST', /finalize$/, () => page.getByRole('alertdialog').getByRole('button', { name: 'Finalizar' }).click());
    const done = page.getByTestId('confirm-accept');
    if (await done.isVisible().catch(() => false)) await done.click();
    await expect(page.getByTestId('process-status')).toHaveText('Finalizado');
    await expect(page.getByTestId('finish-process')).toHaveCount(0);
    await subscribers({ step: 1, kind: 'waiting' });
    await expect(page.getByTestId('row-approve')).toHaveCount(0);
  });
});

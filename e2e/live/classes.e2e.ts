import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { Browser, expect, Locator, Page, test } from '@playwright/test';
import { pickDate } from '../support/fixtures';

/**
 * As ações do módulo Turmas, na tela, contra a API Laravel local e o banco de homologação: a equipe e o professor.
 * Cria contas, aprendizes e um tema descartáveis (e-mails @example.test) e apaga tudo no fim.
 * As rotinas que mexem em todas as turmas ("Atualizar Situação" e "Evoluir Aprendizes") só são abertas e canceladas.
 * A API deve estar rodando com `MAIL_MAILER=log QUEUE_CONNECTION=sync`.
 *   $env:E2E_LIVE='1'; npx playwright test e2e/live/classes.e2e.ts --workers=1
 */
const API_DIR = process.env['E2E_API_DIR'] ?? 'C:/PROJECTS/asam/api-laravel';
const run = randomBytes(4).toString('hex');
const password = `T-${randomBytes(12).toString('hex')}`;
const mark = `E2E-${run.toUpperCase()}`;
const className = `${mark} TURMA PRINCIPAL`;

interface Fixture { staff: string; teacher: string; employee: string; lesson: string; course: string; apprentices: { name: string; email: string }[] }

function fixtures<T>(action: 'create' | 'destroy'): T {
  const output = execFileSync('php', ['artisan', 'tinker', resolve(__dirname, 'support/classes-fixtures.php')], {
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

test.describe('turmas na API real', () => {
  test.skip(process.env['E2E_LIVE'] !== '1', 'defina E2E_LIVE=1 para rodar contra a API local');

  let page: Page;
  let staffPage: Page;
  let data: Fixture;
  let classUrl = '';
  const failures: string[] = [];

  async function signIn(browser: Browser, email: string): Promise<Page> {
    const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1440, height: 900 } });
    const opened = await context.newPage();
    opened.setDefaultTimeout(30_000);
    opened.on('response', response => {
      if (response.url().includes('/api/v2/') && response.status() >= 400) failures.push(`${response.status()} ${response.request().method()} ${response.url().split('/api/v2/')[1]}`);
    });
    opened.on('pageerror', error => failures.push(`erro na página: ${error.message}`));
    await opened.goto('/login');
    await opened.getByLabel('E-mail').fill(email);
    await opened.getByLabel('Senha').fill(password);
    await opened.getByRole('button', { name: /entrar/i }).click();
    await expect(opened).toHaveURL(/\/dashboard/, { timeout: 40_000 });
    return opened;
  }

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(240_000);
    data = fixtures<Fixture>('create');
    page = staffPage = await signIn(browser, data.staff);
  });

  test.afterAll(async () => {
    test.setTimeout(200_000);
    await page?.context().close();
    if (staffPage !== page) await staffPage?.context().close();
    console.log('dados apagados:', JSON.stringify(fixtures('destroy')));
  });

  test.afterEach(async ({}, info) => {
    if (info.status !== info.expectedStatus) await page.screenshot({ path: `tmp/live/turmas-${info.title.replace(/\W+/g, '-').slice(0, 60)}.png` });
    const found = failures.splice(0);
    if (found.length) console.log(`[${info.title}] respostas com erro:\n  ${found.join('\n  ')}`);
    expect.soft(found, 'nenhuma resposta de erro da API nem erro na página').toEqual([]);
  });

  /* ---------- apoio ---------- */

  const input = (scope: Locator | Page, testid: string) => scope.getByTestId(testid).locator('input').first();
  const accept = () => page.getByTestId('confirm-accept').click();
  const row = (text: string) => page.locator('.ngt-data-row', { hasText: text });
  const search = (text: string) => page.getByRole('textbox', { name: 'Pesquisar na tabela' }).first().fill(text);
  const closeAside = () => page.getByRole('dialog').last().getByRole('banner').getByRole('button').first().click();
  const person = (index: number) => data.apprentices[index].name;
  const filterBox = () => page.getByPlaceholder('Pesquisar...', { exact: true }).last();

  async function pick(select: Locator, option: string | RegExp): Promise<void> {
    await select.click();
    await page.getByRole('option', { name: option }).first().click();
  }

  /** Seleção múltipla: marca a caixa da opção e fecha a lista. */
  async function check(select: Locator, option: string | RegExp): Promise<void> {
    await select.click();
    await page.getByRole('checkbox', { name: option }).first().click();
    await page.keyboard.press('Escape');
  }

  /** Espera a gravação que a ação dispara e confere que a API aceitou. */
  async function saving(method: string, path: RegExp, action: () => Promise<unknown>): Promise<void> {
    const answer = page.waitForResponse(response => response.request().method() === method && path.test(response.url()), { timeout: 40_000 });
    await action();
    const response = await answer;
    expect(response.ok(), `${method} ${response.url()} → ${response.status()} ${response.ok() ? '' : await response.text()}`).toBe(true);
  }

  const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString('pt-BR');

  /** Excel baixa um arquivo; o PDF abre a impressão do navegador com a página montada num quadro oculto. */
  async function exports(xlsx: string, pdf: string, expected: string): Promise<void> {
    const download = page.waitForEvent('download');
    await page.getByTestId(xlsx).first().click();
    expect((await download).suggestedFilename()).toMatch(/[.]xlsx$/);
    await page.getByTestId(pdf).first().click();
    await expect(page.frameLocator('iframe[aria-hidden="true"]').last().locator('body')).toContainText(new RegExp(expected, 'i'));
  }

  /* ---------- lista de turmas ---------- */

  test('lista: valida, cadastra, busca, edita e exporta uma turma', async () => {
    await page.goto('/turmas');
    await page.getByTestId('new').click();
    const form = page.getByTestId('crud-form');
    await form.getByTestId('save').click();
    await expect(form.getByText('Você deve informar o nome da turma')).toBeVisible();
    await input(form, 'field-name').fill(className);
    await pick(form.getByTestId('field-course_id'), new RegExp(data.course.slice(0, 20), 'i'));
    await pickDate(page, form.getByTestId('field-started_at'), day(-30));
    await pickDate(page, form.getByTestId('field-ended_at'), day(60));
    await saving('POST', /\/classes$/, () => form.getByTestId('save').click());
    await search(mark);
    await expect(row(mark)).toBeVisible();

    await row(mark).getByRole('button', { name: 'Editar' }).click();
    await input(form, 'field-offered_places').fill('25');
    await saving('PATCH', /\/classes\/[0-9a-f-]+$/, () => form.getByTestId('save').click());
    await expect(form).toHaveCount(0);
    await exports('export-xlsx', 'export-pdf', mark);
  });

  test('lista: disciplinas — educador, carga horária e tema', async () => {
    await page.goto('/turmas');
    await search(mark);
    await row(mark).getByRole('button', { name: 'Disciplinas, temas e avaliações' }).click();
    const panel = page.getByTestId('class-structure');
    await panel.locator('[data-testid^="structure-edit-"]').first().click();
    await pick(panel.getByTestId('structure-employee'), data.employee);
    await saving('PATCH', /\/classrooms\//, () => panel.getByTestId('structure-submit').click());
    await expect(panel.getByTestId('structure-rooms')).toContainText(data.employee);

    const workload = panel.locator('[data-testid^="structure-workload-"]').first();
    await workload.fill('90');
    await saving('PATCH', /\/classrooms\//, () => workload.press('Tab'));

    await panel.locator('[data-testid^="structure-add-lessons-"]').first().click();
    await check(panel.getByTestId('structure-lessons'), data.lesson);
    await saving('POST', /\/lessons$/, () => panel.getByTestId('structure-submit').click());
    await expect(panel.getByTestId('structure-lessons-table')).toContainText(data.lesson);
    await closeAside();
  });

  test('lista: rotinas gerais pedem confirmação, abas abrem e a duplicação cria outra turma', async () => {
    await page.goto('/turmas');
    for (const button of ['classes-update-status', 'classes-evolute']) {
      await page.getByTestId(button).click();
      await page.getByRole('alertdialog').getByRole('button', { name: 'Cancelar' }).click();
    }
    await page.getByTestId('classes-clone').click();
    const clone = page.getByTestId('class-clone');
    await clone.getByTestId('class-clone-classes').click();
    await filterBox().fill(mark);
    await page.getByRole('checkbox', { name: new RegExp(mark, 'i') }).first().click();
    await page.keyboard.press('Escape');
    await saving('POST', /classes\/clone$/, () => clone.getByTestId('class-clone-save').click());
    await search(mark);
    await expect(row(mark)).toHaveCount(2);

    for (const key of ['formation', 'fixed', 'apprentices']) await page.getByTestId(`classes-tab-${key}`).click();
    await expect(page.getByTestId('classes-evolute-table')).toBeVisible();
  });

  /* ---------- visão geral ---------- */

  test('turma: abre a visão geral e matricula os aprendizes', async () => {
    await page.goto('/turmas');
    await search(mark);
    // a turma original é a que tem o educador e o tema; a cópia vem com outro identificador
    await page.locator('.ngt-data-row', { hasText: className }).last().getByRole('button', { name: 'Ver Turma' }).click();
    await expect(page.getByTestId('detail-title')).toContainText(mark);
    classUrl = new URL(page.url()).pathname;

    for (const index of [0, 1]) {
      await page.getByTestId('new').click();
      const form = page.getByTestId('crud-form');
      await form.getByTestId('field-apprentice_ids').click();
      await filterBox().fill(person(index));
      await page.getByRole('option', { name: new RegExp(person(index), 'i') }).first().click();
      await saving('POST', /\/subscribers$/, () => form.getByTestId('save').click());
      await expect(form).toHaveCount(0);
    }
    await expect(page.locator('.ngt-data-row')).toHaveCount(2);
    await page.reload();
    await expect(page.getByTestId('overview-card-subscribers')).toContainText('2');
  });

  test('matriculados: temas, atividades, ocorrência, certificado, crachás e exportação', async () => {
    await page.goto(classUrl);
    const ana = row(person(0));
    await ana.locator('[data-testid^="subscriber-lessons-"]').click();
    const lessons = page.getByTestId('subscriber-lessons');
    const toggle = lessons.locator('input[type="checkbox"]').first();
    await saving('PUT', /\/lessons\//, () => toggle.click());
    await saving('PUT', /\/lessons\//, () => toggle.click());
    await closeAside();

    await ana.getByRole('button', { name: 'Atividades' }).click();
    await expect(page.getByTestId('subscriber-classrooms')).toBeVisible();
    await closeAside();

    await ana.getByRole('button', { name: 'Criar Ocorrência' }).click();
    await expect(page.getByRole('dialog').last()).toContainText(/Observa/i);
    await closeAside();

    await ana.getByRole('button', { name: 'Gerar Certificado' }).click();
    await expect(page.getByRole('dialog').last()).toContainText(/certificado/i);
    await closeAside();

    const badges = page.waitForEvent('download');
    await page.getByTestId('subscribers-badges').click();
    expect((await badges).suggestedFilename()).toMatch(/[.]pdf$/);
    await exports('export-xlsx', 'export-pdf', person(0));
    await page.getByTestId('subscribers-concluded').click();
    await expect(page.locator('.ngt-data-row')).toHaveCount(2);
  });

  test('matriculados: boletim e desempenho abrem', async () => {
    for (const [button, path] of [['Boletim', /boletim$/], ['Desempenho', /desempenho$/]] as const) {
      await page.goto(classUrl);
      await row(person(0)).getByRole('button', { name: button }).click();
      await expect(page).toHaveURL(path);
      await expect(page.getByText(new RegExp(person(0), 'i')).first()).toBeVisible({ timeout: 40_000 });
    }
  });

  async function generateSheet(offset = 2): Promise<void> {
    await page.getByTestId('sheets-new').click();
    const form = page.getByTestId('sheet-form');
    await pick(form.getByTestId('sheet-lesson'), new RegExp(data.lesson, 'i'));
    await pickDate(page, form.getByTestId('sheet-date'), day(offset));
    await saving('POST', /\/attendance-sheets$/, () => form.getByTestId('sheet-save').click());
    await expect(form).toHaveCount(0);
  }

  async function markEveryone(sheet: Locator): Promise<void> {
    await sheet.getByTestId('sheet-select-all').click();
    await sheet.getByTestId('sheet-all-present').click();
    await saving('PATCH', /\/subscribers$/, accept);
  }

  test('listas de presença: gera, lança presença, ocorrência, exporta, edita e mostra o carômetro', async () => {
    await page.goto(`${classUrl}?aba=sheets`);
    await generateSheet();
    await expect(row(data.lesson)).toBeVisible();
    await row(data.lesson).getByRole('button', { name: 'Ver Lista' }).click();
    const sheet = page.getByTestId('sheet-attendance');
    await expect(sheet.locator('.ngt-data-row')).toHaveCount(2);
    await markEveryone(sheet);

    await sheet.getByTestId('sheet-occurrence').click();
    const occurrence = page.getByTestId('sheet-occurrence-form');
    await pick(occurrence.getByTestId('sheet-occurrence-apprentice'), new RegExp(person(0), 'i'));
    await occurrence.getByTestId('sheet-occurrence-draft').fill(`${mark} Sem uniforme`);
    await occurrence.getByTestId('sheet-occurrence-draft').press('Enter');
    await occurrence.getByTestId('sheet-occurrence-note').fill('Registrado pelo teste automático.');
    await saving('POST', /\/occurrences$/, () => occurrence.getByTestId('sheet-occurrence-save').click());
    await expect(occurrence).toHaveCount(0);

    await exports('sheet-excel', 'sheet-pdf', person(0));
    await sheet.locator('[data-testid^="sheet-remove-"]').first().click();
    await saving('DELETE', /\/subscribers\//, accept);
    await expect(sheet.locator('.ngt-data-row')).toHaveCount(1);
    await sheet.getByTestId('sheet-add-open').click();
    await check(page.getByTestId('sheet-add-select'), new RegExp(mark, 'i'));
    await saving('POST', /\/subscribers$/, () => page.getByTestId('sheet-add').click());
    await expect(sheet.locator('.ngt-data-row')).toHaveCount(2);
    await closeAside();

    await row(data.lesson).getByRole('button', { name: 'Carômetro' }).click();
    await expect(page.getByRole('dialog').last()).toContainText(new RegExp(mark, 'i'));
    await closeAside();

    await row(data.lesson).getByRole('button', { name: 'Editar' }).click();
    const form = page.getByTestId('sheet-form');
    await form.getByTestId('sheet-stats').click();
    await saving('PATCH', /\/attendance-sheets\/[0-9a-f-]+$/, () => form.getByTestId('sheet-save').click());
    await page.getByTestId('sheets-all').click();
    await expect(row(data.lesson)).toBeVisible();
  });

  async function createExam(name: string): Promise<void> {
    await page.getByTestId('assessments-exam').click();
    const form = page.getByTestId('assessment-form');
    await pick(form.getByTestId('assessment-classroom'), /.+/);
    await form.getByTestId('exam-name').fill(name);
    await form.getByTestId('exam-grade').fill('10');
    await pickDate(page, form.getByTestId('exam-date'), day(3));
    await saving('POST', /\/exams$/, () => form.getByTestId('assessment-save').click());
    await expect(form).toHaveCount(0);
  }

  /** Abre as notas, inclui os aprendizes se a lista nasceu vazia e grava uma nota. */
  async function grade(name: string): Promise<void> {
    await row(name).getByRole('button', { name: 'Notas' }).click();
    const panel = page.getByTestId('assessment-subscribers');
    const grades = panel.locator('[data-testid^="grade-"]');
    await expect(grades.first().or(panel.getByText('Nenhum aprendiz nesta avaliação.'))).toBeVisible({ timeout: 40_000 });
    if (!await grades.count()) {
      await check(panel.getByTestId('assessment-add-select'), new RegExp(mark, 'i'));
      await saving('POST', /\/subscribers$/, () => panel.getByTestId('assessment-add').click());
    }
    await grades.first().fill('8.5');
    await saving('PATCH', /\/subscribers\//, () => grades.first().press('Tab'));
  }

  test('avaliações: cria a lista avulsa, lança nota e remove um aprendiz', async () => {
    await page.goto(`${classUrl}?aba=exams`);
    const name = `${mark} Avaliação`;
    await createExam(name);
    await expect(row(name)).toBeVisible();
    await grade(name);
    const panel = page.getByTestId('assessment-subscribers');
    await panel.locator('[data-testid^="assessment-remove-"]').last().click();
    await saving('DELETE', /\/subscribers\//, accept);
    await closeAside();
  });

  test('carômetro, interesses e iniciação abrem', async () => {
    await page.goto(`${classUrl}?aba=carometro`);
    await expect(page.locator('#class-tabs')).toContainText(new RegExp(mark, 'i'), { timeout: 40_000 });
    for (const key of ['personality', 'initiation', 'subscribers']) {
      await page.getByTestId(`tab-${key}`).click();
      await expect(page.getByTestId(`tab-${key}`)).toHaveAttribute('aria-pressed', 'true');
      await page.waitForLoadState('networkidle');
    }
  });

  test('ações da turma: ocorrências, faltas, atividades, currículos e transferência', async () => {
    await page.goto(classUrl);
    await page.getByTestId('overview-occurrences').click();
    await expect(page.getByRole('dialog').last()).toContainText(new RegExp(person(0), 'i'), { timeout: 40_000 });
    await closeAside();
    await page.getByTestId('overview-absences').click();
    await expect(page.getByRole('dialog').last()).toBeVisible();
    await page.waitForLoadState('networkidle');
    await closeAside();
    await page.getByTestId('overview-classrooms').click();
    await expect(page.getByRole('dialog').last()).toContainText(data.employee, { ignoreCase: true });
    await closeAside();

    await page.getByTestId('overview-resumes').click();
    await expect(page.getByTestId('overview-resumes')).toBeEnabled({ timeout: 40_000 });

    await page.getByTestId('overview-transfer').click();
    const transfer = page.getByTestId('class-transfer');
    await check(transfer.getByTestId('class-transfer-apprentices'), new RegExp(person(1), 'i'));
    await transfer.getByTestId('class-transfer-class').click();
    await filterBox().fill(mark);
    await page.getByRole('option', { name: new RegExp(mark, 'i') }).first().click();
    await pick(transfer.getByTestId('class-transfer-status'), /andamento/i);
    await saving('POST', /\/subscribers$/, () => transfer.getByTestId('class-transfer-save').click());
    await expect(page.getByTestId('overview-notice')).toContainText('transferido');
  });

  /* ---------- professor ---------- */

  test('professor: vê só as próprias turmas, exporta e abre a turma', async ({ browser }) => {
    page = await signIn(browser, data.teacher);
    await page.goto('/minhas-turmas');
    await expect(row(mark).first()).toBeVisible({ timeout: 40_000 });
    for (const item of await page.locator('.ngt-data-row').all()) await expect(item).toContainText(new RegExp(mark, 'i'));
    await exports('export-xlsx', 'export-pdf', mark);
    await page.goto('/minhas-turmas');
    await page.locator(`.ngt-data-row a[href="${classUrl}"]`).click();
    await expect(page.getByTestId('detail-title')).toContainText(mark);
  });

  test('professor: a tela esconde o que ele não pode fazer', async () => {
    await page.goto(classUrl);
    await expect(row(person(0))).toBeVisible({ timeout: 40_000 });
    await expect(page.getByTestId('overview-occurrences')).toBeVisible();
    for (const hidden of ['overview-transfer', 'overview-absences', 'overview-resumes', 'overview-personality', 'tab-personality', 'tab-initiation', 'new', 'subscribers-badges']) {
      await expect(page.getByTestId(hidden)).toHaveCount(0);
    }
    for (const action of ['Excluir', 'Gerar Certificado', 'Boletim', 'Desempenho']) {
      await expect(row(person(0)).getByRole('button', { name: action })).toHaveCount(0);
    }
    await expect(row(person(0)).getByRole('button', { name: 'Criar Ocorrência' })).toBeVisible();
    await page.getByTestId('tab-exams').click();
    await expect(page.getByTestId('assessments-exam')).toBeVisible();
    await expect(page.getByTestId('assessments-new')).toHaveCount(0);
  });

  test('professor: gera lista, lança presença, registra ocorrência e lança nota', async () => {
    await page.goto(`${classUrl}?aba=sheets`);
    await generateSheet(4);
    await page.getByTestId('sheets-all').click();
    await row(data.lesson).first().getByRole('button', { name: 'Ver Lista' }).click();
    const sheet = page.getByTestId('sheet-attendance');
    await expect(sheet.locator('.ngt-data-row').first()).toBeVisible();
    await markEveryone(sheet);
    await sheet.getByTestId('sheet-occurrence').click();
    const occurrence = page.getByTestId('sheet-occurrence-form');
    await pick(occurrence.getByTestId('sheet-occurrence-apprentice'), new RegExp(person(0), 'i'));
    await occurrence.getByTestId('sheet-occurrence-draft').fill(`${mark} Atraso`);
    await occurrence.getByTestId('sheet-occurrence-draft').press('Enter');
    await occurrence.getByTestId('sheet-occurrence-note').fill('Registrado pelo professor no teste automático.');
    await saving('POST', /\/occurrences$/, () => occurrence.getByTestId('sheet-occurrence-save').click());
    await expect(occurrence).toHaveCount(0);
    await closeAside();

    await page.goto(`${classUrl}?aba=exams`);
    const name = `${mark} Prova do professor`;
    await createExam(name);
    await grade(name);
    await closeAside();
  });

  /* ---------- exclusões ---------- */

  test('equipe: exclui uma turma sem uso', async () => {
    await page.context().close();
    page = staffPage;
    await page.goto('/turmas');
    const name = `${mark} TURMA VAZIA`;
    await page.getByTestId('new').click();
    const form = page.getByTestId('crud-form');
    await input(form, 'field-name').fill(name);
    await pick(form.getByTestId('field-course_id'), new RegExp(data.course.slice(0, 20), 'i'));
    await pickDate(page, form.getByTestId('field-started_at'), day(-10));
    await pickDate(page, form.getByTestId('field-ended_at'), day(60));
    await saving('POST', /\/classes$/, () => form.getByTestId('save').click());
    await search(name);
    await expect(row(name)).toHaveCount(1);
    await row(name).getByRole('button', { name: 'Excluir' }).click();
    await saving('DELETE', /\/classes\/[0-9a-f-]+$/, accept);
    await expect(row(name)).toHaveCount(0);
  });
});

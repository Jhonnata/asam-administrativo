import { expect, Page, test } from '@playwright/test';
import { liveRun, signIn } from './support/live';

/**
 * Listas que saíram do motor genérico, na API real: abrir todas e gravar, editar e excluir registros descartáveis.
 *   $env:E2E_LIVE='1'; npx playwright test e2e/live/lists.e2e.ts --workers=1
 */
const live = liveRun('lists-fixtures.php');

const SCREENS: [string, string][] = [
  ['/academico/classificacoes', 'Classificações'], ['/academico/atividades', 'Atividades socioeducativas'], ['/academico/temas', 'Temas'],
  ['/academico/avaliacoes-gerais', 'Avaliações gerais'], ['/arquivos/categorias', 'Categorias de documentos'], ['/academico/jogos', 'Jogos'],
  ['/academico/quizzes', 'Quizzes'], ['/academico/canvas', 'Canvas'], ['/fluxos-de-trabalho', 'Fluxos de trabalho'], ['/ocorrencias', 'Ocorrências'],
  ['/formularios', 'Formulários'], ['/site/sliders', 'Sliders'], ['/site/menu', 'Menu do site'], ['/site/faq', 'Perguntas frequentes'],
  ['/site/depoimentos', 'Depoimentos'], ['/site/parceiros', 'Parceiros do site'], ['/site/paginas', 'Páginas do site'], ['/site/noticias', 'Notícias'],
];

/** O trace gravaria a senha digitada. */
test.use({ trace: 'off', video: 'off', screenshot: 'off' });

async function open(page: Page, path: string, title: string): Promise<void> {
  const listed = page.waitForResponse(response => response.url().includes('/api/v2/') && response.url().includes('per_page='), { timeout: 60_000 });
  await page.goto(path);
  await expect(page.locator('h1')).toHaveText(title, { timeout: 40_000 });
  await listed;
}

/** A lista é paginada: procura o registro pela busca da própria tabela. */
async function find(page: Page, text: string): Promise<void> {
  await page.getByRole('textbox', { name: 'Pesquisar na tabela' }).fill(text);
  await expect(page.locator('.ngt-data-row', { hasText: text })).toHaveCount(1, { timeout: 40_000 });
}

async function remove(page: Page, text: string): Promise<void> {
  await page.locator('.ngt-data-row', { hasText: text }).getByRole('button', { name: 'Excluir' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir' }).click();
  await expect(page.getByText('Registro excluído.')).toBeVisible({ timeout: 40_000 });
}

test.describe('listas migradas, na API real', () => {
  test.skip(process.env['E2E_LIVE'] !== '1', 'defina E2E_LIVE=1 para rodar contra a API local');

  test.afterAll(async () => {
    test.setTimeout(200_000);
    console.log('dados apagados:', JSON.stringify(live.fixtures('destroy')));
  });

  test('abre as 18 listas e grava, edita e exclui', async ({ page }) => {
    test.setTimeout(900_000);
    const data = live.fixtures<{ email: string; name: string }>('create');
    const failures = await signIn(page, data.email, live.password);
    for (const [path, title] of SCREENS) await test.step(path, () => open(page, path, title));
    expect(failures).toEqual([]);

    const form = page.getByTestId('crud-form');
    const saved = () => expect(page.getByText('Registro criado.')).toBeVisible({ timeout: 40_000 });

    await open(page, '/academico/classificacoes', 'Classificações');
    await page.getByTestId('new').click();
    await form.getByTestId('field-name').locator('input').fill(data.name);
    await form.getByTestId('field-abbreviation').locator('input').fill('E2E');
    await form.getByTestId('field-description').fill('Registro de teste.');
    await form.getByTestId('save').click();
    await saved();
    const name = data.name.toUpperCase();
    await find(page, name);
    await page.locator('.ngt-data-row', { hasText: name }).getByRole('button', { name: 'Editar' }).click();
    await form.getByTestId('field-description').fill('Descrição alterada.');
    await form.getByTestId('save').click();
    await expect(page.getByText('Registro atualizado.')).toBeVisible({ timeout: 40_000 });
    await remove(page, name);
    await page.getByRole('button', { name: 'Excluídos' }).click();
    await find(page, name);
    await page.locator('.ngt-data-row', { hasText: name }).getByRole('button', { name: 'Restaurar' }).click();
    await expect(page.getByText('Registro restaurado.')).toBeVisible({ timeout: 40_000 });

    for (const [path, title] of [['/academico/temas', 'Temas'], ['/arquivos/categorias', 'Categorias de documentos'], ['/academico/quizzes', 'Quizzes']]) {
      await test.step(`grava e exclui em ${path}`, async () => {
        await open(page, path, title);
        await page.getByTestId('new').click();
        await form.getByTestId('field-name').locator('input').fill(data.name);
        await form.getByTestId('save').click();
        await saved();
        await find(page, data.name);
        await remove(page, data.name);
      });
    }
    expect(failures).toEqual([]);
  });
});

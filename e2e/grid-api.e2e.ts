import { expect, test } from './support/fixtures';

const ROW = { table_key: 'admin-apprentices', row_id: '1', parent_row_id: '' };

test.describe('tabelas guardam comentários, atividades e estrutura na v2', () => {
  test.beforeEach(async ({ loggedIn }) => { void loggedIn; });

  test('comentário da linha vai em snake_case para grid/comments e volta na lista', async ({ page, api }) => {
    await page.goto('/aprendizes');
    await expect(page.getByText('CARLA APRENDIZ')).toBeVisible();
    await page.locator('.nifty-flex-cell-inner.ngt-cursor-pointer').first().click();
    const dialog = page.getByRole('dialog', { name: 'Comentários' });
    await expect(dialog).toBeVisible();

    const list = api.last('GET', 'grid/comments');
    expect(Object.fromEntries(list?.query ?? [])).toEqual(ROW);

    await dialog.getByRole('textbox', { name: 'Novo comentário' }).fill('Ligar para a empresa');
    await dialog.getByRole('button', { name: 'Enviar' }).click();
    await expect.poll(() => api.last('POST', 'grid/comments')?.body).toMatchObject({ ...ROW, text: 'Ligar para a empresa' });
    await expect(dialog.getByText('Ligar para a empresa')).toBeVisible();
    expect(await page.evaluate(() => Object.keys(localStorage).filter(key => key.includes('admin-apprentices') && key.includes('comment')))).toEqual([]);
  });

  test('atividades trazem o histórico da auditoria', async ({ page, api }) => {
    api.gridEntries.push({ ...ROW, kind: 'activity', id: 'audit-e1-status', client_id: null, author: 'Bruno Coordenação', text: 'Alterou status', type: 'status', field: 'status', old_value: 'A', new_value: 'I', detail: null, source: 'audit', can_delete: false, created_at: '2026-12-01T13:00:00.000Z' });
    await page.goto('/aprendizes');
    await expect(page.getByText('CARLA APRENDIZ')).toBeVisible();
    await page.locator('.nifty-flex-cell-inner.ngt-cursor-pointer').first().click();
    const dialog = page.getByRole('dialog', { name: 'Comentários' });
    await dialog.getByRole('tab', { name: /Atividades/ }).click();
    await expect(dialog.getByText('Alterou status')).toBeVisible();
    expect(Object.fromEntries(api.last('GET', 'grid/activities')?.query ?? [])).toEqual(ROW);
  });

  test('a estrutura da tabela vem de me/grid-preferences', async ({ page, api }) => {
    api.gridPreferences['admin-apprentices-v3'] = { version: 1, pageSize: 30 };
    await page.goto('/aprendizes');
    await expect(page.getByText('CARLA APRENDIZ')).toBeVisible();
    expect(api.last('GET', 'me/grid-preferences/admin-apprentices-v3')).toBeTruthy();
    await expect.poll(() => api.last('GET', 'apprentices')?.query.get('per_page')).toBe('30');
  });
  test('trocar o tamanho da página grava a estrutura com PATCH', async ({ page, api }) => {
    await page.goto('/aprendizes');
    await expect(page.getByText('CARLA APRENDIZ')).toBeVisible();
    await page.locator('.ngt-pagination__per-page').click();
    await page.getByText('60', { exact: true }).last().click();
    await expect.poll(() => api.last('PATCH', 'me/grid-preferences/admin-apprentices-v3')?.body).toMatchObject({ version: 1, pageSize: 60 });
    expect(api.gridPreferences['admin-apprentices-v3']).toMatchObject({ pageSize: 60 });
  });
});

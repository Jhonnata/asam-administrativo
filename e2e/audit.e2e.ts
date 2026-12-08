import { expect, test } from './support/fixtures';

test.describe('auditoria', () => {
  test.beforeEach(async ({ loggedIn }) => {
    void loggedIn;
  });

  test('lista um campo por linha, com o antes e o depois', async ({ page }) => {
    await page.goto('/auditoria');
    const event = page.getByTestId('audit-event-1');
    await expect(event).toContainText('Ana Admin');
    await expect(event).toContainText('Edição');
    await expect(event).toContainText('phone');
    await expect(event).toContainText('API');
  });

  test('a tabela e o registro vêm da URL e os filtros vão para a API', async ({ page, api }) => {
    await page.goto('/auditoria?table=apprentice&record=10');
    await expect(page.getByTestId('audit-table-filter')).toContainText('apprentice');
    await expect.poll(() => api.last('GET', 'audit')?.query.get('table')).toBe('apprentice');
    expect(api.last('GET', 'audit')?.query.get('record')).toBe('10');

    await page.getByTestId('audit-user').locator('input').fill('Ana');
    await page.getByTestId('audit-field').locator('input').fill('phone');
    await page.getByTestId('audit-apply').click();
    await expect.poll(() => api.last('GET', 'audit')?.query.get('field')).toBe('phone');
    expect(api.last('GET', 'audit')?.query.get('user')).toBe('Ana');
    expect(api.last('GET', 'audit')?.query.get('page')).toBe('1');

    await page.getByTestId('audit-clear').click();
    await expect(page.getByTestId('audit-table-filter')).toHaveCount(0);
    await expect.poll(() => api.last('GET', 'audit')?.query.get('field')).toBeNull();
    expect(api.last('GET', 'audit')?.query.get('table')).toBeNull();
  });
});

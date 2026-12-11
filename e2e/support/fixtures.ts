import { Locator, Page, test as base, expect } from '@playwright/test';
import { ME, MockApi } from './mock-api';

/** Sessão já aberta (evita repetir o login em cada teste). */
export const SESSION = { accessToken: 'access-1', refreshToken: 'refresh-1', expiresAt: Date.now() + 3_600_000, user: ME };

/** O mock da API entra em todo teste (auto), para nada sair para a API real. */
export const test = base.extend<{ api: MockApi; loggedIn: void }>({
  api: [async ({ page }, use) => {
    const api = new MockApi();
    await api.install(page);
    await use(api);
  }, { auto: true }],
  loggedIn: async ({ page, api }, use) => {
    void api;
    await page.addInitScript(session => sessionStorage.setItem('asam.session', JSON.stringify(session)), SESSION);
    await use();
  },
});

/**
 * Escolhe a data no `alg-datepicker` (que não aceita digitação): abre o calendário do campo e
 * anda pelos meses até o dia "dd/mm/aaaa".
 */
export async function pickDate(page: Page, field: Locator, day: string): Promise<void> {
  await field.locator('input').click();
  const [d, m, y] = day.split('/').map(Number);
  const back = new Date(y, m - 1, d) < new Date();
  for (let step = 0; step < 36; step++) {
    const target = page.getByRole('button', { name: day, exact: true });
    if (await target.count()) {
      await target.first().click();
      return;
    }
    await page.getByRole('button', { name: back ? 'anterior' : 'próximo', exact: true }).last().click();
    // o calendário redesenha depois do clique; sem a espera, pulava o mês procurado
    await page.waitForTimeout(150);
  }
  throw new Error(`Data ${day} não encontrada no calendário.`);
}

export { expect };

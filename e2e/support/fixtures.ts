import { test as base, expect } from '@playwright/test';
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

export { expect };

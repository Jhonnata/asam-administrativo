import { defineConfig } from '@playwright/test';

/**
 * Testes de ponta a ponta do administrativo.
 * - `e2e/*.e2e.ts`: API v2 simulada (rápidos, sem banco), rodam sempre;
 * - `e2e/live/*.e2e.ts`: contra a API Laravel local (http://localhost:8000) e o banco de homologação;
 *   só rodam com E2E_EMAIL e E2E_PASSWORD definidos.
 * Usa o Chrome instalado (`channel: 'chrome'`), sem baixar navegadores.
 */
const port = Number(process.env['E2E_PORT'] ?? 4300);

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  workers: process.env['CI'] ? 2 : 4,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: [['list']],
  outputDir: 'tmp/playwright',
  use: {
    colorScheme: 'light',
    baseURL: `http://localhost:${port}`,
    channel: 'chrome',
    headless: true,
    locale: 'pt-BR',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // E2E_SLOWMO=600 desacelera cada ação, para acompanhar com --headed
    launchOptions: { slowMo: Number(process.env['E2E_SLOWMO'] ?? 0) },
  },
  // build de desenvolvimento servido estático: sem recarga do Vite no meio do teste
  webServer: {
    command: `npx ng build --configuration development && node e2e/support/serve.mjs ${port} dist/administrativo/browser`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});

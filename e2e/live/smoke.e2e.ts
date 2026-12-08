import { expect, test } from '@playwright/test';

/**
 * Fumaça contra a API Laravel local (http://localhost:8000) ligada ao banco de homologação.
 * Só leitura: entra, confere o menu e abre as listas. Precisa de uma conta de teste:
 *   $env:E2E_EMAIL='...'; $env:E2E_PASSWORD='...'; npm run e2e:live
 */
const email = process.env['E2E_EMAIL'];
const password = process.env['E2E_PASSWORD'];

/** Telas migradas: título, rota Angular, link legado no menu (`nav`) e o endpoint que a lista chama. */
const SCREENS: { title: string; path: string; legacy: string; api: string }[] = [
  { title: 'Usuários', path: '/usuarios', legacy: 'users', api: '/api/v2/users' },
  { title: 'Funcionários', path: '/funcionarios', legacy: 'employees', api: '/api/v2/employees' },
  { title: 'Permissões de usuários', path: '/permissoes', legacy: 'navigation', api: '/api/v2/modules' },
  { title: 'Módulos e ações', path: '/modulos', legacy: 'config/permissions', api: '/api/v2/modules' },
  { title: 'Departamentos', path: '/cadastros/departamentos', legacy: 'config/department', api: '/api/v2/departments' },
  { title: 'Escolaridades', path: '/cadastros/escolaridades', legacy: 'config/education', api: '/api/v2/schooling' },
  { title: 'Modalidades', path: '/cadastros/modalidades', legacy: 'config/modalities', api: '/api/v2/modalities' },
  { title: 'Profissões', path: '/cadastros/profissoes', legacy: 'config/designation', api: '/api/v2/designations' },
  { title: 'Aprendizes', path: '/aprendizes', legacy: 'apprentice/list', api: '/api/v2/apprentices' },
  { title: 'Contratos', path: '/contratos', legacy: 'contracts', api: '/api/v2/contracts' },
  { title: 'Turmas', path: '/turmas', legacy: 'classes', api: '/api/v2/classes' },
  { title: 'Minhas turmas', path: '/minhas-turmas', legacy: 'classes/teachers', api: '/api/v2/classes' },
  { title: 'Processos de triagem', path: '/processos-seletivos', legacy: 'selection-processes/inProgress', api: '/api/v2/selection-processes' },
];

interface NavItem { link: string | null; items: NavItem[] }

/** Links legados liberados para a conta, achatados. */
function links(items: NavItem[]): string[] {
  return items.flatMap(item => [...(item.link ? [item.link] : []), ...links(item.items)]);
}

// trace, vídeo e captura gravariam o e-mail e a senha digitados: desligados neste arquivo
test.use({ trace: 'off', screenshot: 'off', video: 'off' });

test.describe('API real (homologação)', () => {
  test.skip(!email || !password, 'defina E2E_EMAIL e E2E_PASSWORD para rodar contra a API local');

  test('entra, monta o menu e abre as telas liberadas', async ({ page }) => {
    test.setTimeout(300_000);
    await page.goto('/login');
    await page.getByLabel('E-mail').fill(email!);
    await page.getByLabel('Senha').fill(password!);
    const navigation = page.waitForResponse(response => response.url().includes('/api/v2/me/navigation') && response.ok(), { timeout: 20_000 });
    await page.getByRole('button', { name: /entrar/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });

    const allowed = links(((await (await navigation).json()) as { data: NavItem[] }).data);
    expect(allowed.length, 'o menu da API veio vazio: a conta não vê nenhum módulo').toBeGreaterThan(0);

    const menu = page.locator('aside nav');
    const legacyCalls: string[] = [];
    page.on('request', request => { if (/\/\/h?api\.asam\.org\.br\/(?!api\/v2)/.test(request.url())) legacyCalls.push(request.url()); });
    const screens = SCREENS.filter(screen => allowed.includes(screen.legacy));
    expect(screens.length, 'nenhuma das telas migradas está liberada para esta conta').toBeGreaterThan(0);

    for (const screen of screens) {
      // o item vindo da API aparece no menu (pode estar recolhido dentro do grupo); o nome vem da tabela nav
      await expect(menu.locator(`a[href^="${screen.path}"]`).first()).toBeAttached();
      const loaded = page.waitForResponse(response => response.url().includes(screen.api) && response.request().method() === 'GET', { timeout: 20_000 });
      await page.goto(screen.path);
      const response = await loaded;
      expect(response.status(), `${screen.title}: ${response.url()}`).toBe(200);
      await expect(page.locator('h1')).toHaveText(screen.title);
      await expect(page.getByRole('alert')).toHaveCount(0);
      // nada sai para a API antiga (CI4)
      expect(legacyCalls, 'chamadas para a API antiga').toEqual([]);
      // modo lento: deixa a tela à vista um pouco
      if (Number(process.env['E2E_SLOWMO'] ?? 0) > 0) await page.waitForTimeout(2500);
    }
    console.log('Telas abertas:', screens.map(screen => screen.title).join(', '));
  });
});

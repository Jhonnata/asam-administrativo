/**
 * Endereço da API v2. Não fica no código: vem de `config.json` (pasta `public`), lido antes de o app iniciar.
 * Cada ambiente publica o seu `config.json` com `apiBaseUrl`; o código só conhece o nome dos recursos.
 */
export interface AppConfig {
  apiBaseUrl: string;
}

let base: string | null = null;

/** Lê `config.json` e guarda o endereço da API. Chamado em `main.ts`, antes do bootstrap. */
export async function loadAppConfig(file = 'config.json'): Promise<void> {
  const response = await fetch(file, { cache: 'no-store' });
  if (!response.ok) throw new Error(`não foi possível ler ${file} (${response.status})`);
  const config = (await response.json()) as Partial<AppConfig>;
  if (!config.apiBaseUrl) throw new Error(`${file} sem "apiBaseUrl"`);
  base = new URL(config.apiBaseUrl.replace(/\/*$/, '/'), window.location.href).toString();
}

export function apiBase(): string {
  if (base === null) throw new Error('config.json ainda não foi carregado');
  return base;
}

export function apiUrl(path = ''): string {
  return new URL(path.replace(/^\/+/, ''), apiBase()).toString();
}

/** Pedidos que levam o token: só os da API configurada. */
export function isApiRequest(url: string): boolean {
  return base !== null && url.startsWith(base);
}

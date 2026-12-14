import { environment } from '../../../environments/environment';

/**
 * Endereço da API v2, vindo do `environment` de cada build (`src/environments`).
 * O código só conhece o nome dos recursos.
 */
const base = new URL(environment.apiUrl.replace(/\/*$/, '/'), window.location.href).toString();

export function apiBase(): string {
  return base;
}

export function apiUrl(path = ''): string {
  return new URL(path.replace(/^\/+/, ''), base).toString();
}

/** Pedidos que levam o token: só os da API configurada. */
export function isApiRequest(url: string): boolean {
  return url.startsWith(base);
}

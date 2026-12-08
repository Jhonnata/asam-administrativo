import { HttpInterceptorFn, HttpParams, HttpResponse } from '@angular/common/http';
import { map } from 'rxjs';
import { apiUrl, isApiRequest } from './api-url';
import { camelData } from './case';

const toSnake = (key: string) => key.replace(/[A-Z]/g, char => '_' + char.toLowerCase());

/** Só as chaves do primeiro nível: os valores antes/depois de uma atividade seguem como vieram. */
function snakeTop(body: unknown): unknown {
  if (body === null || typeof body !== 'object' || Array.isArray(body) || body instanceof FormData || body instanceof Blob) return body;
  return Object.fromEntries(Object.entries(body as Record<string, unknown>).map(([key, value]) => [toSnake(key), value]));
}

function snakeParams(params: HttpParams): HttpParams {
  return params.keys().reduce((next, key) => next.delete(key).set(toSnake(key), params.get(key) ?? ''), params);
}

/**
 * Ponte entre o grid-table e a v2. Comentários e atividades (`grid/comments`, `grid/activities`): a tabela fala camelCase e
 * espera a lista ou o item solto; a v2 fala snake_case dentro de `{data}`. Estrutura das tabelas
 * (`me/grid-preferences/`): só tira o `{data}`, o objeto é guardado como o grid-table enviou. O catálogo de
 * tabelas (`grid/tables`, `grid/catalogs`) passa sem mudança.
 */
export const gridApiInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isApiRequest(request.url)) return next(request);

  if (request.url.startsWith(apiUrl('grid/comments')) || request.url.startsWith(apiUrl('grid/activities'))) {
    const converted = request.clone({ params: snakeParams(request.params), body: snakeTop(request.body) });
    return next(converted).pipe(map(event => event instanceof HttpResponse ? event.clone({ body: camelData(event.body) }) : event));
  }

  if (request.url.startsWith(apiUrl('me/grid-preferences/'))) {
    return next(request).pipe(map(event => event instanceof HttpResponse ? event.clone({ body: (event.body as { data?: unknown } | null)?.data ?? null }) : event));
  }

  return next(request);
};

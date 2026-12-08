import { HttpErrorResponse } from '@angular/common/http';

/** Corpo de erro da API v2: `{error: {code, message, details: {fields}}, request_id}`. */
interface ApiErrorBody {
  error?: { code?: string; message?: string; details?: { fields?: Record<string, string[]> } } | string;
  messages?: { error?: string } | string;
  message?: string;
}

/** Mensagem legível de um erro da API (v2 ou CI4) ou da rede. */
export function apiErrorMessage(error: unknown, fallback = 'Não foi possível concluir a operação.'): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'Sem conexão com a API. Confira se ela está no ar.';
    const body = (error.error ?? {}) as ApiErrorBody;
    if (typeof body.error === 'object' && body.error?.message) return body.error.message;
    if (typeof body.messages === 'string') return body.messages;
    if (typeof body.messages === 'object' && body.messages?.error) return body.messages.error;
    if (body.message) return body.message;
    if (error.status === 403) return 'Você não tem permissão para esta ação.';
  }
  return error instanceof Error && error.message ? error.message : fallback;
}

/** Erros por campo de uma validação (422) da v2. */
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof HttpErrorResponse)) return {};
  const body = (error.error ?? {}) as ApiErrorBody;
  const fields = typeof body.error === 'object' ? body.error?.details?.fields ?? {} : {};
  return Object.fromEntries(Object.entries(fields).map(([field, messages]) => [field, messages[0] ?? '']));
}

export function errorCode(error: unknown): string | null {
  if (!(error instanceof HttpErrorResponse)) return null;
  const body = (error.error ?? {}) as ApiErrorBody;
  return typeof body.error === 'object' ? body.error?.code ?? null : null;
}

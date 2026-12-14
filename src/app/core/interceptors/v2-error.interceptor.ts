import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

interface V2ErrorBody {
  error?: { message?: string; details?: { fields?: Record<string, string[]> } };
  [key: string]: unknown;
}

/**
 * Os componentes do grid-table leem `message`/`title` no topo do corpo do erro, e a v2 manda
 * `{error: {message, details: {fields}}}`. Sem isto, a edição na célula mostrava "Http failure response… 422".
 * Acrescenta `message` (a primeira mensagem de campo, ou a da API) e, em gravações, o título "Não foi possível salvar";
 * o envelope original continua igual para `apiErrorMessage` e `fieldErrors`.
 */
export const v2ErrorInterceptor: HttpInterceptorFn = (request, next) => next(request).pipe(
  catchError((error: unknown) => {
    if (!(error instanceof HttpErrorResponse) || !error.error || typeof error.error !== 'object') return throwError(() => error);
    const body = error.error as V2ErrorBody;
    if (!body.error || typeof body.error !== 'object' || 'message' in body) return throwError(() => error);
    const fields = Object.values(body.error.details?.fields ?? {});
    const message = fields.find(messages => messages?.length)?.[0] ?? body.error.message;
    if (!message) return throwError(() => error);
    return throwError(() => new HttpErrorResponse({
      error: { ...body, message, ...(request.method === 'GET' ? {} : { title: 'Não foi possível salvar' }) },
      headers: error.headers,
      status: error.status,
      statusText: error.statusText,
      url: error.url ?? undefined,
    }));
  }),
);

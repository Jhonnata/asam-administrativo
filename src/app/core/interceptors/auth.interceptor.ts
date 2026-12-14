import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { isApiRequest } from '../services/api-url';
import { AuthStore } from '../services/auth.store';
import { SKIP_REFRESH } from '../services/auth.service';

const withToken = (request: HttpRequest<unknown>, token: string) =>
  request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });

/**
 * Leva o token às duas APIs. Perto de vencer, renova antes de enviar; um 401 da v2 renova uma vez
 * e repete o pedido. Sem renovação possível, volta ao login.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthStore);
  const router = inject(Router);

  if (!isApiRequest(request.url) || request.headers.has('Authorization')) return next(request);

  if (request.context.get(SKIP_REFRESH)) {
    const token = auth.accessToken();
    return next(token ? withToken(request, token) : request);
  }

  const expired = () => {
    auth.expire();
    void router.navigateByUrl('/login?reason=expired');
  };

  return from(auth.validToken()).pipe(
    switchMap(token => next(token ? withToken(request, token) : request).pipe(
      catchError((error: unknown) => {
        if (!(error instanceof HttpErrorResponse) || error.status !== 401 || !token) return throwError(() => error);
        return from(auth.renew()).pipe(switchMap(renewed => {
          if (!renewed) { expired(); return throwError(() => error); }
          return next(withToken(request, renewed));
        }));
      }),
    )),
  );
};

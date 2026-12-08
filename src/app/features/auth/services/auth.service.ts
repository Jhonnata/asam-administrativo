import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpContext, HttpContextToken } from '@angular/common/http';
import { map } from 'rxjs';
import { apiUrl } from '../../../core/api-url';
import { ApiNavItem, ApiUser, AuthSession, LoginCredentials, PermissionMap } from '../models/auth.models';

/** Pedidos de autenticação não passam pela renovação automática do interceptor. */
export const SKIP_REFRESH = new HttpContextToken<boolean>(() => false);
const noRefresh = () => new HttpContext().set(SKIP_REFRESH, true);

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  login(credentials: LoginCredentials) {
    return this.http.post<{ data: AuthSession }>(apiUrl('auth/login'), { ...credentials, audience: 'staff' }, { context: noRefresh() })
      .pipe(map(body => body.data));
  }

  refresh(refreshToken: string) {
    return this.http.post<{ data: AuthSession }>(apiUrl('auth/refresh'), { refresh_token: refreshToken }, { context: noRefresh() })
      .pipe(map(body => body.data));
  }

  logout(refreshToken: string | null) {
    return this.http.post<void>(apiUrl('auth/logout'), refreshToken ? { refresh_token: refreshToken } : {}, { context: noRefresh() });
  }

  me() {
    return this.http.get<{ data: ApiUser }>(apiUrl('auth/me')).pipe(map(body => body.data));
  }

  navigation() {
    return this.http.get<{ data: ApiNavItem[] }>(apiUrl('me/navigation')).pipe(map(body => body.data));
  }

  permissions() {
    return this.http.get<{ data: { modules: PermissionMap } }>(apiUrl('me/permissions')).pipe(map(body => body.data.modules));
  }
}

import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../core/api-error';
import { AuthService } from '../services/auth.service';
import { AuthSession, LoginCredentials, StoredSession } from '../models/auth.models';
import { AuthState } from '../models/auth.models';

/**
 * A sessão fica no sessionStorage: vale só para a aba e some ao fechá-la (o refresh token não
 * sobrevive ao navegador). Dentro da aba, um F5 recupera a sessão sem pedir login de novo.
 */
const SESSION_KEY = 'asam.session';
/** Renova o acesso um pouco antes de vencer. */
const RENEW_MARGIN_MS = 30_000;

function readSession(): StoredSession | null {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    const session = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? 'null') as StoredSession | null;
    return session?.accessToken && session.refreshToken ? session : null;
  } catch {
    return null;
  }
}

function toStored(session: AuthSession): StoredSession {
  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresAt: Date.now() + session.expires_in * 1000,
    user: session.user,
  };
}

function writeSession(session: StoredSession | null): void {
  if (typeof sessionStorage === 'undefined') return;
  if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else sessionStorage.removeItem(SESSION_KEY);
}

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState<AuthState>({ session: readSession(), navigation: [], permissions: {}, accessLoaded: false, loading: false, error: null }),
  withComputed(({ session, permissions }) => ({
    isAuthenticated: computed(() => session() !== null),
    accessToken: computed(() => session()?.accessToken ?? null),
    user: computed(() => session()?.user ?? null),
    userName: computed(() => session()?.user.name ?? null),
    /** E-mail, usado como nome quando a conta não tem nome. */
    scope: computed(() => session()?.user.email ?? null),
    /** Perfis legados (ADM, COO, PTN...): decidem a visão do painel. */
    rules: computed(() => (session()?.user.legacy_profiles ?? []).map(profile => profile.key)),
    dashboardRole: computed(() => session()?.user.legacy_profiles?.[0]?.key ?? 'DEF'),
    /** Teste de permissão para menus e botões (a API sempre confere de novo). */
    can: computed(() => {
      const map = permissions();
      return (module: string, action = 'view') => (map[module] ?? []).includes(action);
    }),
  })),
  withComputed(({ rules, can }) => {
    /** Professor como a API entende: perfil PFR sem um perfil privilegiado (ADM, DEV). */
    const isTeacher = computed(() => rules().includes('PFR') && !rules().some(rule => rule === 'ADM' || rule === 'DEV'));
    return {
      isTeacher,
      /** Turma, matrículas, certificados e testes aplicados: o professor só consulta. */
      canManageClasses: computed(() => !isTeacher() && can()('classes', 'update')),
      /** Presença e notas: a equipe precisa de "alterar"; o professor, de "cadastrar" (só nas salas dele). */
      canLaunchClasses: computed(() => can()('classes', isTeacher() ? 'create' : 'update')),
    };
  }),
  withMethods((store, api = inject(AuthService)) => {
    let renewing: Promise<string | null> | null = null;

    const start = (session: AuthSession) => {
      const stored = toStored(session);
      writeSession(stored);
      patchState(store, { session: stored, error: null });
    };

    const clear = () => {
      writeSession(null);
      patchState(store, { session: null, navigation: [], permissions: {}, accessLoaded: false, loading: false });
    };

    /** Troca o refresh token por um novo par; pedidos simultâneos esperam a mesma troca. */
    const renew = (): Promise<string | null> => {
      const refreshToken = store.session()?.refreshToken;
      if (!refreshToken) return Promise.resolve(null);
      renewing ??= firstValueFrom(api.refresh(refreshToken))
        .then(session => { start(session); return session.access_token; })
        .catch(() => { clear(); return null; })
        .finally(() => { renewing = null; });
      return renewing;
    };

    return {
      async login(credentials: LoginCredentials): Promise<boolean> {
        patchState(store, { loading: true, error: null });
        try {
          start(await firstValueFrom(api.login(credentials)));
          patchState(store, { loading: false });
          return true;
        } catch (error: unknown) {
          patchState(store, { loading: false, error: apiErrorMessage(error, 'Não foi possível entrar. Confira suas credenciais e tente novamente.') });
          return false;
        }
      },

      /** Menu e permissões do usuário; chamado ao abrir o painel. */
      async loadAccess(force = false): Promise<void> {
        if (store.accessLoaded() && !force) return;
        try {
          const [navigation, permissions] = await Promise.all([firstValueFrom(api.navigation()), firstValueFrom(api.permissions())]);
          patchState(store, { navigation, permissions, accessLoaded: true });
        } catch {
          patchState(store, { accessLoaded: true });
        }
      },

      /** Token válido para um pedido: renova antes se estiver para vencer. */
      async validToken(): Promise<string | null> {
        const session = store.session();
        if (!session) return null;
        return session.expiresAt - RENEW_MARGIN_MS > Date.now() ? session.accessToken : renew();
      },

      renew,

      async logout(): Promise<void> {
        const refreshToken = store.session()?.refreshToken ?? null;
        if (store.session()) await firstValueFrom(api.logout(refreshToken)).catch(() => undefined);
        clear();
      },

      /** Sessão encerrada pela API (token recusado e renovação falhou). */
      expire(): void { clear(); },
    };
  }),
);

import { HttpClient } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage, fieldErrors } from '../../../core/api-error';
import { apiUrl } from '../../../core/api-url';
import { PublicId } from '../../../core/public-id';
import { StatusFilter, statusParams } from '../../../shared/components/status-filter/status-filter.component';
import { ApiResource } from '../../../shared/services/api-resource';
import { ApiUser } from '../../auth/models/auth.models';
import { AuthStore } from '../../auth/states/auth.store';
import { EMPTY_USER_FORM, userColumns } from '../configs/users.configs';
import { ExportFormat, UserFormState, UserFormValue, UsersPermissions, UsersState } from '../models/users.models';
import { exportUsers } from '../users-exports';

const INITIAL: UsersState = { status: 'active', notice: null, error: null, exporting: null, employeeNames: {}, form: EMPTY_USER_FORM, version: 0 };

/** Corpo do POST/PATCH. A senha só vai quando preenchida; na própria conta a API só aceita nome e e-mail. */
function userBody(value: UserFormValue, record: ApiUser | null, self: boolean): Record<string, unknown> {
  const body: Record<string, unknown> = { name: value.name.trim(), email: value.email.trim() };
  if (self) return body;
  body['employee_id'] = value.employeeId || null;
  body['partner_id'] = value.partnerId || null;
  body['activated'] = value.activated;
  if (value.password) body['password'] = value.password;
  const profileChanged = !record || value.profile !== (record.legacy_profiles?.[0]?.key ?? null);
  if (value.profile && profileChanged) {
    body['legacy_profile'] = value.profile;
    body['legacy_flags'] = value.flags.length ? value.flags : ['read'];
  }
  return body;
}

/** Estado da tela de usuários: filtro, avisos, exportação, formulário e ações sobre as contas. */
export const UsersStore = signalStore(
  withState<UsersState>(INITIAL),
  withComputed((state, auth = inject(AuthStore)) => {
    const permissions = computed<UsersPermissions>(() => ({
      create: auth.can()('users', 'create'),
      update: auth.can()('users', 'update'),
      delete: auth.can()('users', 'delete'),
      access: auth.can()('access-control', 'view'),
    }));
    return {
      permissions,
      selfId: computed(() => auth.user()?.id ?? null),
      columns: computed(() => userColumns(permissions().update && state.status() !== 'deleted')),
    };
  }),
  withMethods((store, api = inject(ApiResource), http = inject(HttpClient)) => {
    const patchForm = (form: Partial<UserFormState>) => patchState(store, state => ({ form: { ...state.form, ...form } }));

    const flash = (message: string): void => {
      patchState(store, { notice: message });
      setTimeout(() => { if (store.notice() === message) patchState(store, { notice: null }); }, 4000);
    };

    const changed = (message: string): void => {
      flash(message);
      patchState(store, state => ({ version: state.version + 1 }));
    };

    const run = async (action: () => Promise<unknown>, message: string): Promise<void> => {
      patchState(store, { error: null });
      try {
        await action();
        changed(message);
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      }
    };

    return {
      flash,

      setStatus(status: StatusFilter): void {
        patchState(store, { status });
      },

      async loadEmployeeNames(): Promise<void> {
        try {
          const employees = await api.all<{ id: PublicId; name: string }>('employees');
          patchState(store, { employeeNames: Object.fromEntries(employees.map(employee => [employee.id, employee.name])) });
        } catch {
          // sem permissão em funcionários a tabela mostra só o id
        }
      },

      /** Limpa o formulário e carrega as opções dos selects. */
      async openForm(): Promise<void> {
        patchState(store, { form: EMPTY_USER_FORM });
        try {
          const [profiles, employees, partners] = await Promise.all([
            api.get<{ key: string; name: string | null }[]>('profiles'),
            api.all<{ id: PublicId; name: string }>('employees', { active: 1 }).catch(() => []),
            api.all<{ id: PublicId; name: string; cnpj: string | null }>('partners', { branch_type: 'Matriz' }).catch(() => []),
          ]);
          patchForm({
            profiles: profiles.map(profile => ({ id: profile.key, text: `${profile.name ?? profile.key} (${profile.key})` })),
            employees: employees.map(employee => ({ id: employee.id, text: employee.name })),
            partners: partners.map(partner => ({ id: partner.id, text: partner.cnpj ? `${partner.name} · ${partner.cnpj}` : partner.name })),
          });
        } catch (error: unknown) {
          patchForm({ error: apiErrorMessage(error, 'Não foi possível carregar os perfis.') });
        }
      },

      /** Cria ou atualiza; devolve `false` quando a API recusa (os erros ficam em `form`). */
      async save(record: ApiUser | null, value: UserFormValue): Promise<boolean> {
        const body = userBody(value, record, record?.id !== undefined && record.id === store.selfId());
        patchForm({ saving: true, error: null, errors: {} });
        try {
          await (record ? api.update<ApiUser>('users', record.id, body) : api.create<ApiUser>('users', body));
          patchForm({ saving: false });
          changed(record ? 'Usuário atualizado.' : 'Usuário criado.');
          return true;
        } catch (error: unknown) {
          patchForm({ saving: false, errors: fieldErrors(error), error: apiErrorMessage(error) });
          return false;
        }
      },

      remove: (user: ApiUser) => run(() => api.remove('users', user.id), 'Usuário excluído.'),

      restore: (user: ApiUser) => run(() => api.restore('users', user.id), 'Usuário restaurado.'),

      /** Excel/PDF com todas as páginas do filtro atual (como o `showExport` do legado). */
      async export(format: ExportFormat): Promise<void> {
        patchState(store, { exporting: format, error: null });
        try {
          const users: ApiUser[] = [];
          for (let page = 1; page <= 200; page++) {
            const body = await firstValueFrom(http.get<{ data: ApiUser[]; meta?: { last_page?: number } }>(apiUrl('users'), { params: { ...statusParams(store.status()), page, per_page: 100 } }));
            users.push(...(body.data ?? []));
            if (!body.meta || page >= (body.meta.last_page ?? 1) || !body.data?.length) break;
          }
          exportUsers(format, users, store.employeeNames());
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
        } finally {
          patchState(store, { exporting: null });
        }
      },
    };
  }),
);

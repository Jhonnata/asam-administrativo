import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage, fieldErrors } from '../../../core/api-error';
import { StatusFilter, statusParams } from '../../../shared/components/status-filter/status-filter.component';
import { ApiResource } from '../../../shared/services/api-resource';
import { AuthStore } from '../../auth/states/auth.store';
import { EMPTY_LOOKUP_FORM, lookupColumns } from '../configs/lookup.configs';
import { ExportFormat, LookupConfig, LookupFormState, LookupFormValue, LookupPermissions, LookupRecord, LookupState } from '../models/lookup.models';
import { exportLookups } from '../settings-exports';

const INITIAL: LookupState = {
  config: { resource: '', singular: '', plural: '' },
  status: 'active', notice: null, error: null, exporting: null, form: EMPTY_LOOKUP_FORM, version: 0,
};

/** Corpo do POST/PATCH: o código do perfil só vai na criação; o da modalidade pode ficar vazio. */
function lookupBody(value: LookupFormValue, config: LookupConfig, record: LookupRecord | null): Record<string, unknown> {
  const body: Record<string, unknown> = { name: value.name.trim(), activated: value.activated };
  if (config.profile) {
    if (!record) body['uuid'] = value.uuid.trim().toUpperCase();
    body['description'] = value.description.trim() || null;
  }
  if (config.modality) {
    body['uuid'] = value.uuid.trim() || null;
    body['description'] = value.description.trim() || null;
  }
  return body;
}

/** Estado da tela de um cadastro auxiliar: qual cadastro, filtro, avisos, exportação, formulário e ações. */
export const LookupStore = signalStore(
  withState<LookupState>(INITIAL),
  withComputed((state, auth = inject(AuthStore)) => {
    const permissions = computed<LookupPermissions>(() => {
      const module = state.config().module ?? 'settings';
      return { create: auth.can()(module, 'create'), update: auth.can()(module, 'update'), delete: auth.can()(module, 'delete') };
    });
    return {
      permissions,
      columns: computed(() => lookupColumns(state.config(), permissions().update && state.status() !== 'deleted')),
    };
  }),
  withMethods((store, api = inject(ApiResource)) => {
    const patchForm = (form: Partial<LookupFormState>) => patchState(store, state => ({ form: { ...state.form, ...form } }));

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

      setConfig(config: LookupConfig): void {
        patchState(store, { config, notice: null, error: null });
      },

      setStatus(status: StatusFilter): void {
        patchState(store, { status, notice: null });
      },

      openForm(): void {
        patchState(store, { form: EMPTY_LOOKUP_FORM });
      },

      /** Cria ou atualiza; devolve `false` quando a API recusa (os erros ficam em `form`). */
      async save(record: LookupRecord | null, value: LookupFormValue): Promise<boolean> {
        const config = store.config();
        const body = lookupBody(value, config, record);
        patchForm({ saving: true, error: null, errors: {} });
        try {
          await (record ? api.update<LookupRecord>(config.resource, record.id, body) : api.create<LookupRecord>(config.resource, body));
          patchForm({ saving: false });
          changed(record ? 'Registro atualizado.' : 'Registro criado.');
          return true;
        } catch (error: unknown) {
          patchForm({ saving: false, errors: fieldErrors(error), error: apiErrorMessage(error) });
          return false;
        }
      },

      remove: (record: LookupRecord) => run(() => api.remove(store.config().resource, record.id), 'Registro excluído.'),

      restore: (record: LookupRecord) => run(() => api.restore(store.config().resource, record.id), 'Registro restaurado.'),

      /** Excel/PDF com todos os registros do filtro atual (o `showExport` do legado). */
      async export(format: ExportFormat): Promise<void> {
        const config = store.config();
        patchState(store, { exporting: format, error: null });
        try {
          exportLookups(format, config, await api.all<LookupRecord>(config.resource, statusParams(store.status())));
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
        } finally {
          patchState(store, { exporting: null });
        }
      },
    };
  }),
);

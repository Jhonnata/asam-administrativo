import { HttpClient } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage, fieldErrors } from '@core/models/api-error';
import { apiUrl } from '@core/services/api-url';
import { AuthStore } from '@core/services/auth.store';
import { PublicId } from '@core/utils/public-id';
import { StatusFilter } from '@shared/components/status-filter/status-filter.component';
import { ApiResource } from '@shared/services/api-resource';
import { EMPTY_EDITOR } from '../configs/reports.configs';
import { Report, ReportCheck, ReportEditorState, ReportsState } from '../models/reports.models';

const INITIAL: ReportsState = {
  tab: 'cards', status: 'active', cards: [], loading: true, profiles: [], editor: EMPTY_EDITOR,
  sql: { loading: false, sql: '', bindings: [], error: null }, notice: null, error: null, version: 0,
};

/** O texto da definição vira o objeto que a API recebe; texto que não é JSON vira erro na tela. */
function parseDefinition(text: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text);
    return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

/** Relatórios: cartões para executar e cadastro (nome, permissão, descrição, definição, SQL). */
export const ReportsStore = signalStore(
  withState<ReportsState>(INITIAL),
  withComputed((_, auth = inject(AuthStore)) => ({
    permissions: computed(() => ({
      create: auth.can()('reports', 'create') && auth.can()('reports', 'update'),
      update: auth.can()('reports', 'update'),
      delete: auth.can()('reports', 'delete'),
      export: auth.can()('reports', 'export'),
    })),
  })),
  withMethods((store, api = inject(ApiResource), http = inject(HttpClient)) => {
    const patchEditor = (editor: Partial<ReportEditorState>) => patchState(store, state => ({ editor: { ...state.editor, ...editor } }));

    const changed = (notice: string): void => {
      patchState(store, state => ({ notice, version: state.version + 1 }));
      setTimeout(() => { if (store.notice() === notice) patchState(store, { notice: null }); }, 4000);
    };

    const run = async (action: () => Promise<unknown>, message: string): Promise<boolean> => {
      patchState(store, { error: null });
      try {
        await action();
        changed(message);
        return true;
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
        return false;
      }
    };

    const loadCards = async (): Promise<void> => {
      patchState(store, { loading: true });
      try {
        const cards: Report[] = [];
        for (let page = 1; page <= 20; page++) {
          const body = await firstValueFrom(http.get<{ data: Report[]; meta?: { last_page?: number } }>(apiUrl('reports'), { params: { activated: 1, per_page: 200, page } }));
          cards.push(...(body.data ?? []));
          if (!body.meta || page >= (body.meta.last_page ?? 1)) break;
        }
        patchState(store, { cards, loading: false });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error), loading: false });
      }
    };

    return {
      loadCards,

      setTab(tab: ReportsState['tab']): void {
        patchState(store, { tab });
        if (tab === 'cards') void loadCards();
      },

      setStatus(status: StatusFilter): void {
        patchState(store, state => ({ status, version: state.version + 1 }));
      },

      changed,

      async openEditor(id: PublicId | null): Promise<void> {
        patchState(store, { editor: { ...EMPTY_EDITOR, loading: id !== null } });
        const profiles = api.get<{ key: string; name: string | null }[]>('profiles')
          .then(list => patchState(store, { profiles: list.map(item => ({ id: item.key, text: `${item.name ?? item.key} (${item.key})` })) }))
          .catch(() => undefined);
        if (id !== null) {
          try {
            const report = await api.get<Report>(`reports/${id}`);
            patchEditor({
              loading: false,
              value: { name: report.name, description: report.description ?? '', profiles: report.profiles ?? [], definition: report.definition ? JSON.stringify(report.definition, null, 2) : '' },
            });
          } catch (error: unknown) {
            patchEditor({ loading: false, error: apiErrorMessage(error) });
          }
        }
        await profiles;
      },

      async check(text: string): Promise<void> {
        const definition = parseDefinition(text);
        if (!definition) {
          patchEditor({ problems: ['A definição não é um JSON válido.'], checked: false });
          return;
        }
        try {
          const result = await api.create<ReportCheck>('reports/validate', { definition });
          patchEditor({ problems: Object.entries(result.errors ?? {}).flatMap(([path, list]) => list.map(message => `${path}: ${message}`)), checked: result.valid, error: null });
        } catch (error: unknown) {
          patchEditor({ error: apiErrorMessage(error), checked: false });
        }
      },

      async save(id: PublicId | null, value: ReportEditorState['value']): Promise<boolean> {
        const definition = value.definition.trim() ? parseDefinition(value.definition) : null;
        if (value.definition.trim() && !definition) {
          patchEditor({ problems: ['A definição não é um JSON válido.'], checked: false });
          return false;
        }
        const body: Record<string, unknown> = { name: value.name.trim(), description: value.description.trim() || null, profiles: value.profiles };
        if (definition) body['definition'] = definition;
        patchEditor({ saving: true, error: null, problems: [] });
        try {
          await (id === null ? api.create('reports', body) : api.update('reports', id, body));
          patchEditor({ saving: false });
          changed(id === null ? 'Relatório cadastrado.' : 'Relatório atualizado.');
          return true;
        } catch (error: unknown) {
          patchEditor({ saving: false, error: apiErrorMessage(error), problems: Object.values(fieldErrors(error)).flat() as string[] });
          return false;
        }
      },

      async loadSql(id: PublicId): Promise<void> {
        patchState(store, { sql: { loading: true, sql: '', bindings: [], error: null } });
        try {
          const result = await api.get<{ sql: string; bindings: unknown[] }>(`reports/${id}/sql`);
          patchState(store, { sql: { loading: false, sql: result.sql, bindings: result.bindings, error: null } });
        } catch (error: unknown) {
          patchState(store, { sql: { loading: false, sql: '', bindings: [], error: apiErrorMessage(error) } });
        }
      },

      remove: (report: Report) => run(() => api.remove('reports', report.id), 'Relatório removido.'),

      restore: (report: Report) => run(() => api.restore('reports', report.id), 'Relatório restaurado.'),
    };
  }),
);

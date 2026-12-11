import { HttpClient } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../core/api-error';
import { apiUrl } from '../../../core/api-url';
import { camelKeys } from '../../../core/case';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { AuthStore } from '../../auth/states/auth.store';
import { ENROLMENT_STATUS, GENDER_LABEL } from '../configs/subscribers.configs';
import { GridRequest, Overview, Page, SORT_FIELDS, SubscribersState, View } from '../models/process-subscribers.models';
import { ApplicantDetails, Subscriber, SubscriberActivity } from '../models/subscriber-profile.models';
import { exportSubscribers } from '../selection-exports';

const INITIAL: SubscribersState = {
  processId: '', record: null, overview: null, counts: {}, view: { kind: 'all', gender: null }, scope: 'all', query: '', order: null,
  rows: [], person: null, interviewActivities: null, revision: 0, selected: new Set(), error: null, notice: null, exporting: null,
};

/** Inscritos de um processo seletivo: visão por etapa, filtros, seleção em lote e exportação. */
export const ProcessSubscribersStore = signalStore(
  withState<SubscribersState>(INITIAL),
  withComputed((state, auth = inject(AuthStore)) => {
    const steps = computed(() => state.overview()?.steps ?? []);
    const open = computed(() => state.record()?.['current_status'] !== 'finished');
    const canDecide = computed(() => auth.can()('selection-processes', 'approve'));
    const stepView = computed(() => { const view = state.view(); return view.kind === 'all' ? null : view.step; });
    const allChecked = computed(() => state.rows().length > 0 && state.rows().every(row => !row.number || state.selected().has(row.number)));
    return {
      steps,
      open,
      canDecide,
      stepView,
      allChecked,
      selectable: computed(() => stepView() !== null && open() && canDecide()),
      someChecked: computed(() => !allChecked() && state.rows().some(row => state.selected().has(row.number))),
      genderViews: computed(() => {
        const counts = state.overview()?.subscribers;
        const items = [
          { id: null as string | null, text: 'Inscritos · Todos', count: counts?.total ?? 0 },
          { id: 'F', text: 'Inscritos · Feminino', count: counts?.female ?? 0 },
          { id: 'M', text: 'Inscritos · Masculino', count: counts?.male ?? 0 },
        ];
        if (Number(state.record()?.['lgbt_places'] ?? 0) > 0 || (counts?.lgbt ?? 0) > 0) items.push({ id: 'O', text: 'Inscritos · LGBTQIA+', count: counts?.lgbt ?? 0 });
        return items;
      }),
      title: computed(() => {
        const view = state.view();
        if (view.kind === 'all') return `Inscritos - ${view.gender ? GENDER_LABEL[view.gender] : 'Todos'}`;
        return `${view.step.order}ª - ${view.step.name}`;
      }),
      subtitle: computed(() => {
        const kind = state.view().kind;
        return kind === 'waiting' ? 'Candidatos aguardando seleção' : kind === 'approved' ? 'Candidatos selecionados' : 'Todos os inscritos no processo';
      }),
      emptyText: computed(() => {
        const kind = state.view().kind;
        return kind === 'waiting' ? 'Ninguém aguardando seleção nesta etapa.' : kind === 'approved' ? 'Ninguém selecionado nesta etapa ainda.' : 'Nenhum inscrito encontrado.';
      }),
    };
  }),
  withMethods((store, api = inject(ApiResource), http = inject(HttpClient)) => {
    const params = (): Record<string, string | number> => {
      const view = store.view();
      const result: Record<string, string | number> = {};
      if (view.kind === 'all') {
        if (view.gender) result['gender'] = view.gender;
        if (store.scope() !== 'all') result['scope'] = store.scope();
      } else {
        result['step_id'] = view.step.step_id;
        result['step_result'] = view.kind === 'waiting' ? 'waiting' : 'approved';
      }
      if (store.query()) result['q'] = store.query();
      const order = store.order();
      if (order) { result['sort'] = order.sort; result['direction'] = order.direction; }
      return result;
    };

    const fetch = (page: number, perPage: number, query = params()): Promise<Page> =>
      firstValueFrom(http.get<Page>(apiUrl(`selection-processes/${store.processId()}/subscribers`), { params: { ...query, page, per_page: perPage } }));

    /** Uma página para a tabela: ela manda a busca, a ordem e o tamanho. */
    const loadPage = async (request: GridRequest): Promise<{ items: any[]; totalItems: number }> => {
      const sort = SORT_FIELDS.find(field => field === request.sort?.field) ?? null;
      patchState(store, { query: request.filter.trim(), order: sort ? { sort, direction: request.sort!.direction } : null, error: null });
      try {
        const body = await fetch(request.page, request.pageSize, { ...params(), with_comments: 1 });
        // Os comentários vêm com a linha, para o balão já mostrar quem tem; o grid-table os lê em camelCase.
        const rows = (body.data ?? []).map(row => ({ ...row, comments: camelKeys((row as { comments?: unknown }).comments ?? []) }));
        patchState(store, { rows });
        return { items: rows, totalItems: Number(body.meta?.total ?? rows.length) };
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error), rows: [] });
        throw error;
      }
    };

    const reload = (): void => patchState(store, ({ revision }) => ({ revision: revision + 1 }));

    /** Etapas e totais; cada etapa já vem com quantos aguardam e quantos foram selecionados (os números do menu). */
    const loadOverview = async (id: PublicId): Promise<void> => {
      try {
        const overview = await api.get<Overview>(`selection-processes/${id}/overview`);
        const counts = Object.fromEntries(overview.steps.map(step => [step.step_id, step.subscribers ?? { waiting: 0, approved: 0 }]));
        patchState(store, { overview, counts });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      }
    };

    const situation = (row: Subscriber): { label: string; tone: string } => {
      const kind = store.view().kind;
      if (kind === 'waiting' && row.passage?.disapproved) return { label: 'Não selecionado', tone: 'r' };
      if (kind === 'all') {
        const disapproved = row.steps.some(step => step.disapproved && !step.approved);
        if (row.status === 'inProgress') return disapproved ? { label: 'Não selecionado', tone: 'r' } : { label: row.current_step_name ?? 'Em andamento', tone: 'b' };
      }
      return ENROLMENT_STATUS[row.status] ?? { label: row.status, tone: 'n' };
    };

    /** Executa uma ação; a mensagem devolvida vira aviso (`null` = cancelada). */
    const run = async (action: () => Promise<string | null>): Promise<void> => {
      patchState(store, { error: null, notice: null });
      try {
        const message = await action();
        if (message !== null) patchState(store, { notice: message });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      }
    };

    return {
      loadPage,
      reload,
      loadOverview,
      situation,
      run,
      async loadInterviewActivities(number: string): Promise<void> {
        patchState(store, { interviewActivities: null, error: null });
        try {
          // O interceptor do grid-table entrega a lista solta, em camelCase.
          const all = await firstValueFrom(http.get<SubscriberActivity[]>(apiUrl('grid/activities'), { params: { tableKey: 'admin-selection-enrollments', rowId: number } }));
          // Na lista de uma etapa, só o que foi feito nas entrevistas dela.
          const step = store.stepView();
          patchState(store, { interviewActivities: all.filter(activity => step ? activity.field === `interview:${step.step_id}` : activity.field?.startsWith('interview:')) });
        } catch (error: unknown) {
          patchState(store, { interviewActivities: [], error: apiErrorMessage(error) });
        }
      },
      async viewPerson(applicantId: number | string): Promise<void> {
        patchState(store, { person: null, error: null });
        try {
          patchState(store, { person: await api.get<ApplicantDetails>(`applicants/${applicantId}`) });
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
        }
      },

      setContext: (processId: string, record: Record<string, any>): void => patchState(store, { processId, record }),

      choose: (view: View): void => patchState(store, { view, rows: [], query: '', order: null, selected: new Set<string>(), notice: null }),
      setScope: (value: string | null): void => patchState(store, { scope: value ?? 'all', query: '', order: null }),

      toggle(number: string): void {
        const selected = new Set(store.selected());
        if (selected.has(number)) selected.delete(number); else selected.add(number);
        patchState(store, { selected });
      },

      toggleAll(): void {
        const all = store.allChecked();
        const selected = new Set(store.selected());
        for (const row of store.rows().filter(item => item.number)) { if (all) selected.delete(row.number); else selected.add(row.number); }
        patchState(store, { selected });
      },

      /** Lista e contadores de novo, depois de uma ação. */
      refresh(): void {
        patchState(store, { selected: new Set<string>() });
        reload();
        void loadOverview(store.processId());
      },

      async export(format: 'xlsx' | 'pdf'): Promise<void> {
        patchState(store, { exporting: format, error: null });
        try {
          const rows: Subscriber[] = [];
          for (let page = 1; page <= 100; page++) {
            const body = await fetch(page, 200);
            rows.push(...body.data);
            if (page >= (body.meta?.last_page ?? 1) || !body.data.length) break;
          }
          exportSubscribers(
            format,
            `inscritos-${store.view().kind === 'all' ? 'processo' : 'etapa'}-${store.processId()}`,
            `${store.record()?.['name']} · ${store.title()}`,
            rows,
            row => situation(row).label,
          );
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
        } finally {
          patchState(store, { exporting: null });
        }
      },
    };
  }),
);

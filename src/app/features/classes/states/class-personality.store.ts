import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { ClassPersonalityState, Row } from '../models/class-personality-tab.models';

const INITIAL: ClassPersonalityState = { classId: '', tests: [], applications: [], selected: null, attempts: [], results: {}, loading: true, busy: false, notice: null, error: null };

/** Testes de personalidade aplicados à turma. */
export const ClassPersonalityStore = signalStore(
  withState<ClassPersonalityState>(INITIAL),
  withMethods((store, api = inject(ApiResource)) => {
    let canApply = false;
    const path = () => `classes/${store.classId()}/personality-attempts`;

    const load = async (): Promise<void> => {
      patchState(store, { loading: true });
      try {
        const [applications, tests] = await Promise.all([
          api.get<Row[]>(path()),
          store.tests().length || !canApply ? Promise.resolve(null) : api.all<Row>('personality-tests'),
        ]);
        patchState(store, { applications });
        if (tests) patchState(store, { tests: tests.map(test => ({ id: test['id'], text: test['title'] ?? test['name'] })) });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      } finally {
        patchState(store, { loading: false });
      }
    };

    const run = async (action: () => Promise<string | null>): Promise<boolean> => {
      patchState(store, { busy: true, error: null, notice: null });
      try {
        const notice = await action();
        if (notice) patchState(store, { notice });
        return true;
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
        return false;
      } finally {
        patchState(store, { busy: false });
      }
    };

    const open = async (application: Row): Promise<void> => {
      patchState(store, { selected: application, attempts: [], results: {} });
      await run(async () => {
        patchState(store, { attempts: await api.get<Row[]>(`${path()}/apprentices`, { test_id: application['test_id'], date: String(application['applied_date']).slice(0, 10) }) });
        return null;
      });
    };

    return {
      open,
      close: (): void => patchState(store, { selected: null }),

      init(classId: string, mayApply: boolean): void {
        canApply = mayApply;
        patchState(store, { classId });
        void load();
      },

      async apply(testId: number | null): Promise<boolean> {
        const ok = await run(async () => {
          await api.create(path(), { test_id: testId, all: true });
          return 'Teste aplicado à turma.';
        });
        await load();
        return ok;
      },

      async loadResult(attempt: number): Promise<void> {
        await run(async () => {
          const detail = await api.get<Row>(`personality-attempts/${attempt}`);
          patchState(store, { results: { ...store.results(), [attempt]: detail['result'] ?? {} } });
          return null;
        });
      },

      async act(attempt: number, kind: 'reapply' | 'reset'): Promise<void> {
        await run(async () => {
          await api.create(`personality-attempts/${attempt}/${kind}`, {});
          return kind === 'reapply' ? 'Teste reaplicado.' : 'Teste zerado.';
        });
        const application = store.selected();
        if (application) await open(application);
        await load();
      },
    };
  }),
);

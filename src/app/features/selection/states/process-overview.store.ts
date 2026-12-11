import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { AuthStore } from '../../auth/states/auth.store';
import { PROCESS_STATUS } from '../configs/processes.configs';
import { Finalized, LinkedTest, OverviewState, Overview, Step, TestKind } from '../models/process-overview.models';

const DAY = 86_400_000;
const testsPath = (kind: TestKind) => (kind === 'knowledge' ? 'knowledge-tests' : 'personality-tests');

const INITIAL: OverviewState = {
  id: '', record: null, data: null, error: null, notice: null, saving: false, copied: false, linking: null, testOptions: [], admissionDescription: null,
};

/** Visão geral de um processo seletivo: números, etapas, testes vinculados e inscrição manual. */
export const ProcessOverviewStore = signalStore(
  withState<OverviewState>(INITIAL),
  withComputed(state => ({
    status: computed(() => {
      const current = String(state.record()?.['current_status'] ?? '—');
      return PROCESS_STATUS[current] ?? { label: current, tone: 'n', hint: '' };
    }),
    /** Quanto do período de inscrições já passou, em %. */
    period: computed(() => {
      const start = Date.parse(String(state.record()?.['started_at'] ?? ''));
      const end = Date.parse(String(state.record()?.['ended_at'] ?? ''));
      if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0;
      return Math.round(Math.min(100, Math.max(0, ((Date.now() - start) / (end + DAY - start)) * 100)));
    }),
    kpis: computed(() => {
      const info = state.data();
      const row = state.record();
      if (!info || !row) return [];
      const unlimited = Boolean(row['unlimited_places']);
      const make = (key: string, text: string, value: number, places: number, available: number, color: string) => ({
        key, label: text, value, available, color,
        percent: places > 0 ? Math.min(100, Math.round((value * 100) / places)) : 0,
        hint: unlimited ? 'Vagas ilimitadas' : `${available} vagas disponíveis`,
      });
      const list = [
        make('total', 'Total de inscritos', info.subscribers.total, Number(row['offered_places'] ?? 0), info.available.total, '#2f9e6b'),
        make('male', 'Masculinas', info.subscribers.male, Number(row['male_places'] ?? 0), info.available.male, '#3d6fa8'),
        make('female', 'Femininas', info.subscribers.female, Number(row['female_places'] ?? 0), info.available.female, '#b0568a'),
      ];
      if (Number(row['lgbt_places'] ?? 0) > 0) list.push(make('lgbt', 'LGBTQIA+', info.subscribers.lgbt, Number(row['lgbt_places']), info.available.lgbt, '#7a5cb8'));
      return list;
    }),
  })),
  withMethods((store, api = inject(ApiResource), auth = inject(AuthStore)) => {
    const fail = (error: unknown): void => patchState(store, { error: apiErrorMessage(error) });

    const flash = (message: string): void => {
      patchState(store, { notice: message });
      setTimeout(() => patchState(store, { notice: null }), 4000);
    };

    /** A descrição fica no cadastro do processo de admissão; sem acesso a ele, a tela segue sem a descrição. */
    const loadAdmission = async (): Promise<void> => {
      const id = store.record()?.['admission_process_id'];
      if (!id) return;
      const admission = await api.get<{ description: string | null }>(`admission-processes/${id}`).catch(() => null);
      patchState(store, { admissionDescription: admission?.description ?? null });
    };

    const load = async (): Promise<void> => {
      void loadAdmission();
      try {
        patchState(store, { data: await api.get<Overview>(`selection-processes/${store.id()}/overview`) });
      } catch (error: unknown) {
        fail(error);
      }
    };

    return {
      load,
      setContext: (id: string, record: Record<string, any>): void => patchState(store, { id, record }),
      can: (action: string, module = 'selection-processes'): boolean => auth.can()(module, action),
      cancelLink: (): void => patchState(store, { linking: null }),

      async copy(url: unknown): Promise<void> {
        await navigator.clipboard?.writeText(String(url)).catch(() => undefined);
        patchState(store, { copied: true });
        setTimeout(() => patchState(store, { copied: false }), 2000);
      },

      /** Testes da etapa (como os botões "Teste" e "Personalidade" das etapas na lista antiga). */
      async startLink(step: Step, kind: TestKind): Promise<void> {
        patchState(store, { testOptions: [], linking: { step: step.step_id, kind } });
        const linked = new Set((kind === 'knowledge' ? step.knowledge_tests : step.personality_tests)?.map(test => test.id) ?? []);
        try {
          const rows = await api.all<Record<string, any>>(testsPath(kind), { active: 1 });
          patchState(store, { testOptions: rows.filter(row => !linked.has(row['id'])).map(row => ({ id: row['id'], text: String(row['name'] ?? row['title'] ?? '#' + row['id']) })) });
        } catch (error: unknown) {
          fail(error);
        }
      },

      async link(chosen: number[]): Promise<void> {
        const target = store.linking();
        if (!target || !chosen.length) return;
        patchState(store, { saving: true, error: null });
        try {
          await api.create(`selection-processes/${store.id()}/${testsPath(target.kind)}`, { step_id: target.step, [target.kind === 'knowledge' ? 'knowledge_ids' : 'test_ids']: chosen });
          patchState(store, { linking: null });
          flash('Teste vinculado à etapa.');
          await load();
        } catch (error: unknown) {
          fail(error);
        } finally {
          patchState(store, { saving: false });
        }
      },

      async unlink(kind: TestKind, test: LinkedTest): Promise<void> {
        patchState(store, { error: null });
        try {
          await api.remove(`selection-processes/${store.id()}/${testsPath(kind)}`, test.uuid);
          flash('Teste removido da etapa.');
          await load();
        } catch (error: unknown) {
          fail(error);
        }
      },

      applicantAdded(): void {
        flash('Candidato inscrito no processo.');
      },

      /** Finaliza a etapa atual do processo. */
      async nextStep(): Promise<boolean> {
        patchState(store, { error: null });
        try {
          await api.create(`selection-processes/${store.id()}/next-step`, {});
          flash('Etapa finalizada.');
          return true;
        } catch (error: unknown) {
          fail(error);
          return false;
        }
      },

      /** Encerra o processo: aprova quem ficou na última etapa e cria os aprendizes. */
      async finalize(): Promise<Finalized | null> {
        patchState(store, { saving: true, error: null });
        try {
          const result = await api.create<Finalized>(`selection-processes/${store.id()}/finalize`, { create_apprentices: true });
          flash('Processo finalizado.');
          return result;
        } catch (error: unknown) {
          fail(error);
          return null;
        } finally {
          patchState(store, { saving: false });
        }
      },
    };
  }),
);

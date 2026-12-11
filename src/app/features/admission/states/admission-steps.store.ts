import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { withForm } from '../../../shared/states/with-form';
import { AuthStore } from '../../auth/states/auth.store';
import { AdmissionStep, StepFormValue } from '../models/admission-step-form.models';
import { AdmissionStepsState, CatalogStep } from '../models/admission-steps.models';

const INITIAL: AdmissionStepsState = { processId: '', steps: [], catalog: [], choice: null, choiceOrder: 1, busy: false, error: null, notice: null };

/** Etapas de um processo de admissão: lista, inclusão, edição e remoção. */
export const AdmissionStepsStore = signalStore(
  withState<AdmissionStepsState>(INITIAL),
  withForm(),
  withComputed((state, auth = inject(AuthStore)) => ({
    canEdit: computed(() => auth.can()('admission-processes', 'update')),
    available: computed(() => state.catalog().filter(item => !state.steps().some(step => step.step_id === item.id))),
    nextOrder: computed(() => Math.max(0, ...state.steps().map(step => step.order ?? 0)) + 1),
  })),
  withMethods((store, api = inject(ApiResource)) => {
    const path = () => `admission-processes/${store.processId()}`;

    const show = (steps: AdmissionStep[]): void => {
      patchState(store, { steps: [...steps].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) });
      patchState(store, { choiceOrder: store.nextOrder() });
    };

    const loadCatalog = async (): Promise<void> => {
      patchState(store, { catalog: await api.all<CatalogStep>('admission-steps').catch(() => [] as CatalogStep[]) });
    };

    /** Ação que devolve o processo com as etapas atualizadas. */
    const change = async (action: () => Promise<Record<string, any>>, message: string): Promise<AdmissionStep[] | null> => {
      patchState(store, { error: null, notice: null, busy: true });
      try {
        const steps = ((await action())['steps'] ?? []) as AdmissionStep[];
        show(steps);
        patchState(store, { notice: message });
        return steps;
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
        return null;
      } finally {
        patchState(store, { busy: false });
      }
    };

    return {
      show,
      loadCatalog,
      setProcess: (processId: string): void => patchState(store, { processId }),
      choose: (choice: number | null): void => patchState(store, { choice }),
      setChoiceOrder: (choiceOrder: number | string): void => patchState(store, { choiceOrder }),

      /** Inclui a etapa escolhida; devolve a nova lista. */
      async add(): Promise<AdmissionStep[] | null> {
        const order = Number(store.choiceOrder());
        const choice = store.choice();
        if (!choice) return null;
        if (!Number.isInteger(order) || order < 1) {
          patchState(store, { error: 'Informe o Nº da etapa.' });
          return null;
        }
        const steps = await change(() => api.create<Record<string, any>>(`${path()}/steps`, { step_id: choice, order }), 'Etapa incluída.');
        patchState(store, { choice: null });
        return steps;
      },

      remove: (step: AdmissionStep) => change(async () => {
        await api.remove(`${path()}/steps`, step.step_id);
        return api.get<Record<string, any>>(path());
      }, 'Etapa removida.'),

      /** Cria ou altera uma etapa pelo formulário; devolve a nova lista. */
      async save(step: AdmissionStep | null, value: StepFormValue): Promise<AdmissionStep[] | null> {
        const errors: Record<string, string> = {};
        if (!value.name.trim()) errors['name'] = 'Informe o título da etapa.';
        if (!Number.isInteger(value.order) || value.order < 1) errors['order'] = 'Informe o passo (1 ou mais).';
        if (Object.keys(errors).length) {
          store.setErrors(errors);
          return null;
        }
        const body = { name: value.name.trim(), icon: value.icon.trim() || null, description: value.description || null, order: value.order };
        let steps: AdmissionStep[] = [];
        const ok = await store.submit(async () => {
          const process = step
            ? await api.update<Record<string, any>>(`${path()}/steps`, step.step_id, body)
            : await api.create<Record<string, any>>(`${path()}/steps`, body);
          steps = (process['steps'] ?? []) as AdmissionStep[];
        });
        if (!ok) return null;
        show(steps);
        patchState(store, { notice: step ? 'Etapa atualizada.' : 'Etapa criada.' });
        void loadCatalog();
        return steps;
      },
    };
  }),
);

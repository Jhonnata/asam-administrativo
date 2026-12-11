import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage, fieldErrors } from '../../../core/api-error';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { AdmissionOption, ProcessFormState, Region } from '../models/selection-process-form.models';

const INITIAL: ProcessFormState = {
  loading: false, saving: false, savingAdmission: false, error: null, notice: null, errors: {}, enrolled: false, current: null, regions: [], admissions: [],
};

/** Dados de apoio e gravação do formulário de processo seletivo. */
export const ProcessFormStore = signalStore(
  withState<ProcessFormState>(INITIAL),
  withMethods((store, api = inject(ApiResource)) => {
    const loadAdmissions = async (): Promise<void> => {
      patchState(store, { admissions: await api.all<AdmissionOption>('admission-processes').catch(() => [] as AdmissionOption[]) });
    };

    return {
      loadOptions(): void {
        void api.get<Region[]>('selection-processes/regions').then(regions => patchState(store, { regions })).catch(() => undefined);
        void loadAdmissions();
      },

      /** Registro completo e se já há inscritos; devolve o registro para preencher o formulário. */
      async loadRecord(id: PublicId): Promise<Record<string, any> | null> {
        patchState(store, { loading: true });
        try {
          const [current, overview] = await Promise.all([
            api.get<Record<string, any>>(`selection-processes/${id}`),
            api.get<{ has_enrollments: boolean }>(`selection-processes/${id}/overview`).catch(() => ({ has_enrollments: false })),
          ]);
          patchState(store, { current, enrolled: Boolean(overview.has_enrollments) });
          return current;
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
          return null;
        } finally {
          patchState(store, { loading: false });
        }
      },

      setErrors: (errors: Record<string, string>): void => patchState(store, { errors }),
      setError: (error: string | null): void => patchState(store, { error }),

      clearError(key: string): void {
        if (!store.errors()[key]) return;
        const { [key]: _, ...errors } = store.errors();
        patchState(store, { errors });
      },

      async createAdmission(body: Record<string, unknown>): Promise<AdmissionOption | null> {
        patchState(store, { savingAdmission: true, error: null });
        try {
          const created = await api.create<AdmissionOption>('admission-processes', body);
          await loadAdmissions();
          return created;
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
          return null;
        } finally {
          patchState(store, { savingAdmission: false });
        }
      },

      /** Grava; devolve o processo salvo ou `null` quando a API recusa. */
      async save(resource: string, body: Record<string, unknown>): Promise<Record<string, any> | null> {
        patchState(store, { saving: true, error: null, notice: null });
        try {
          const current = store.current();
          return current ? await api.update<Record<string, any>>(resource, current['id'], body) : await api.create<Record<string, any>>(resource, body);
        } catch (error: unknown) {
          patchState(store, { errors: fieldErrors(error), error: apiErrorMessage(error) });
          return null;
        } finally {
          patchState(store, { saving: false });
        }
      },

      /** Processo privado novo: fica aberto para a equipe copiar o link gerado. */
      keepOpen: (current: Record<string, any>): void => patchState(store, { current, notice: 'Processo criado. Copie o link do processo privado abaixo.' }),
    };
  }),
);

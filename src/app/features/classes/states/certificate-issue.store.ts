import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { CertificateData, CertificateIssueState } from '../models/certificate-issue.models';

/** Dados e registro da emissão do certificado de um aprendiz. */
export const CertificateIssueStore = signalStore(
  withState<CertificateIssueState>({ data: null, loading: true, saving: false, error: '', notice: '' }),
  withMethods((store, api = inject(ApiResource)) => {
    let path = '';
    return {
      setError: (error: string): void => patchState(store, { error }),
      clearMessages: (): void => patchState(store, { error: '', notice: '' }),

      async load(classId: string, apprentice: string): Promise<CertificateData | null> {
        path = `classes/${classId}/subscribers/${apprentice}/certificate`;
        try {
          const data = await api.get<CertificateData>(path);
          patchState(store, { data });
          return data;
        } catch (error) {
          patchState(store, { error: apiErrorMessage(error, 'Não foi possível carregar os dados do certificado.') });
          return null;
        } finally {
          patchState(store, { loading: false });
        }
      },

      async register(data: Record<string, unknown>): Promise<boolean> {
        patchState(store, { saving: true });
        try {
          await api.create(path, { data });
          patchState(store, { notice: 'Certificado emitido e registrado.' });
          return true;
        } catch (error) {
          patchState(store, { error: apiErrorMessage(error, 'O certificado foi aberto, mas a emissão não foi registrada.') });
          return false;
        } finally {
          patchState(store, { saving: false });
        }
      },
    };
  }),
);

import { patchState, signalStoreFeature, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage, fieldErrors } from '@core/models/api-error';
import { FormState } from '../models/form-state.models';

const EMPTY: FormState = { saving: false, error: null, errors: {} };

/**
 * Formulário de painel lateral: a página passa `store.form` como entrada ao componente,
 * que só mostra o andamento e os erros.
 */
export function withForm() {
  return signalStoreFeature(
    withState<{ form: FormState }>({ form: EMPTY }),
    withMethods(store => ({
      resetForm: (): void => patchState(store, { form: EMPTY }),

      /** Erros da validação feita na tela, antes de enviar. */
      setErrors: (errors: Record<string, string>): void => patchState(store, { form: { ...EMPTY, errors } }),

      clearError(key: string): void {
        if (!store.form().errors[key]) return;
        const { [key]: _, ...errors } = store.form().errors;
        patchState(store, { form: { ...store.form(), errors } });
      },

      /** Grava; devolve `false` quando a API recusa (os erros ficam em `form`). */
      async submit(action: () => Promise<unknown>): Promise<boolean> {
        patchState(store, { form: { ...EMPTY, saving: true } });
        try {
          await action();
          patchState(store, { form: EMPTY });
          return true;
        } catch (error: unknown) {
          patchState(store, { form: { saving: false, errors: fieldErrors(error), error: apiErrorMessage(error) } });
          return false;
        }
      },
    })),
  );
}

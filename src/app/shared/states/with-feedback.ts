import { patchState, signalStoreFeature, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '@core/models/api-error';
import { FeedbackState } from '../models/feedback.models';

/** Aviso, erro e recarga: o que toda store de tela com ações precisa. */
export function withFeedback() {
  return signalStoreFeature(
    withState<FeedbackState>({ notice: null, error: null, version: 0 }),
    withMethods(store => {
      const flash = (message: string): void => {
        patchState(store, { notice: message });
        setTimeout(() => { if (store.notice() === message) patchState(store, { notice: null }); }, 4000);
      };
      const changed = (message: string): void => {
        flash(message);
        patchState(store, state => ({ version: state.version + 1 }));
      };
      const fail = (error: unknown, fallback?: string): void => patchState(store, { error: apiErrorMessage(error, fallback) });
      return {
        flash,
        changed,
        fail,
        clearFeedback: (): void => patchState(store, { notice: null, error: null }),
        /** Executa uma ação; no sucesso avisa e recarrega, na falha mostra o erro. */
        async run(action: () => Promise<unknown>, message: string): Promise<boolean> {
          patchState(store, { error: null });
          try {
            await action();
            changed(message);
            return true;
          } catch (error: unknown) {
            fail(error);
            return false;
          }
        },
      };
    }),
  );
}

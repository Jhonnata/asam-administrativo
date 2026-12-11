import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { PublicId } from '../../../core/public-id';
import { SelectOption } from '../models/interview.models';
import { InterviewService } from '../services/interview.service';

/** Processos seletivos e etapas dos filtros da agenda da triagem. */
export const InterviewFiltersStore = signalStore(
  withState<{ processes: SelectOption[]; steps: SelectOption[] }>({ processes: [], steps: [] }),
  withMethods((store, service = inject(InterviewService)) => ({
    /** Devolve a mensagem quando falha, para a tela mostrar. */
    async loadProcesses(): Promise<string | null> {
      try {
        patchState(store, { processes: await service.processes() });
        return null;
      } catch (error: unknown) {
        return apiErrorMessage(error);
      }
    },

    async loadSteps(process: PublicId | null): Promise<string | null> {
      patchState(store, { steps: [] });
      if (!process) return null;
      try {
        patchState(store, { steps: await service.processSteps(process) });
        return null;
      } catch (error: unknown) {
        return apiErrorMessage(error);
      }
    },
  })),
);

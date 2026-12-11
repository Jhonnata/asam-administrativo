import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage, fieldErrors } from '../../../core/api-error';
import { InterviewFormState } from '../models/interview-calendar.models';
import { Interview, InterviewPayload, ProcessSchedule } from '../models/interview.models';
import { InterviewService } from '../services/interview.service';

/** Entrevista aberta no painel: registro, histórico de alterações e gravação. */
export const InterviewFormStore = signalStore(
  withState<InterviewFormState>({ record: null, loading: false, saving: false, error: null, errors: {}, history: [], partners: [] }),
  withMethods((store, service = inject(InterviewService)) => ({
    searchPeople: (term: string) => service.searchPeople(term),

    /** As empresas só são buscadas quando o campo aparece, e uma vez só. */
    async loadPartners(): Promise<void> {
      if (store.partners().length) return;
      try {
        patchState(store, { partners: await service.partners() });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      }
    },

    async remove(id: string): Promise<boolean> {
      patchState(store, { saving: true, error: null });
      try {
        await service.remove(id);
        return true;
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
        return false;
      } finally {
        patchState(store, { saving: false });
      }
    },

    async load(id: string): Promise<Interview | null> {
      patchState(store, { loading: true });
      /* Sem acesso ao histórico ele simplesmente não aparece. */
      void service.history(id).then(history => patchState(store, { history })).catch(() => patchState(store, { history: [] }));
      try {
        const record = await service.find(id);
        patchState(store, { record });
        return record;
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
        return null;
      } finally {
        patchState(store, { loading: false });
      }
    },

    /** Grava a edição, o agendamento novo ou o agendamento em lote da triagem. */
    async save(id: string | null, schedule: ProcessSchedule | null, body: InterviewPayload, advance = false): Promise<Interview | null> {
      patchState(store, { saving: true, error: null, errors: {} });
      try {
        if (schedule) return await service.createForProcess(schedule.processId, body);
        if (id === null) return await service.create(body);
        const saved = await service.update(id, body);
        /* "Enviar para a próxima etapa" marcado: aprova depois de gravar a presença. */
        if (advance) await service.nextStep(id, saved);
        return saved;
      } catch (error: unknown) {
        patchState(store, { errors: fieldErrors(error), error: apiErrorMessage(error) });
        return null;
      } finally {
        patchState(store, { saving: false });
      }
    },
  })),
);

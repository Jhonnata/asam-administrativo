import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '@core/models/api-error';
import { AsamCalendarRange } from '@shared/components/asam-calendar/asam-calendar.component';
import { ymd } from '../models/interview.dates';
import { toCalendarDots, toCalendarEvent } from '../models/interview.mappers';
import { EMPTY_FILTERS, InterviewFilters } from '../models/interview.models';
import { InterviewService } from '../services/interview.service';
import { InterviewCalendarState, Params } from '../models/interview-calendar.models';
import { InterviewMenuAction } from '../models/interview-menu.models';

const INITIAL: InterviewCalendarState = {
  byProcess: false, range: null, filters: EMPTY_FILTERS, events: [], dots: null, loading: false, error: null, notice: null,
};

function toParams(range: AsamCalendarRange, filters: InterviewFilters, byProcess: boolean): Params {
  const { process, step, status, mine, disapproved, search, tags } = filters;
  const params: Params = { from: ymd(range.from), to: ymd(range.to) };
  if (process) params['selection_process_id'] = process;
  if (step) params['step_id'] = step;
  if (status) params['status'] = status;
  if (mine) params['mine'] = true;
  if (byProcess && !disapproved) params['disapproved'] = false;
  if (search.trim()) params['q'] = search.trim();
  if (tags.length) params['tag'] = tags.join(',');
  return params;
}

/** Estado da agenda: o período à vista, os filtros e o que veio da API. Vive enquanto a tela está aberta. */
export const InterviewCalendarStore = signalStore(
  withState(INITIAL),
  withMethods((store, service = inject(InterviewService)) => {
    let requests = 0;

    const load = async (): Promise<void> => {
      const range = store.range();
      if (!range || (store.byProcess() && !store.filters().process)) return;
      const request = ++requests;
      patchState(store, { loading: true, error: null });
      try {
        const params = toParams(range, store.filters(), store.byProcess());
        if (range.view === 'year') {
          const totals = await service.summary(params);
          if (request === requests) patchState(store, { dots: toCalendarDots(totals), events: [] });
        } else {
          const rows = await service.list({ ...params, per_page: 500 });
          if (request === requests) patchState(store, { dots: null, events: rows.map(toCalendarEvent) });
        }
      } catch (error: unknown) {
        if (request === requests) patchState(store, { events: [], error: apiErrorMessage(error) });
      } finally {
        if (request === requests) patchState(store, { loading: false });
      }
    };

    const flash = (message: string): void => {
      patchState(store, { notice: message });
      setTimeout(() => patchState(store, { notice: null }), 4000);
    };

    const run = async (action: () => Promise<unknown>, message: string): Promise<void> => {
      try {
        await action();
        flash(message);
        await load();
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      }
    };

    return {
      load,

      /** Ação escolhida no menu do botão direito. */
      async perform(action: InterviewMenuAction): Promise<void> {
        const { id, row } = action;
        switch (action.kind) {
          case 'return':
            return run(() => service.giveReturn(id, action.value, action.note), action.value === 'RP' ? 'Retorno positivo registrado.' : 'Retorno negativo registrado.');
          case 'attend':
            return run(async () => {
              if (!row.attended) await service.markAttended(id);
              if (action.approve) await service.nextStep(id, row);
            }, action.approve ? 'Presença marcada e inscrição aprovada na etapa.' : 'Presença marcada.');
          case 'next-step':
            return run(() => service.nextStep(id, row), 'Inscrição aprovada na etapa e enviada para a próxima.');
          case 'deactivate':
            return run(() => service.deactivate(id), 'Entrevista desativada.');
          case 'email':
            try {
              await service.sendEmail(id);
              flash('E-mail enviado.');
            } catch (error: unknown) {
              patchState(store, { error: apiErrorMessage(error) });
            }
        }
      },
      start(byProcess: boolean): void {
        /* A agenda geral abre nas entrevistas de quem está logado, como no admin antigo. */
        patchState(store, { byProcess, filters: { ...store.filters(), mine: !byProcess } });
      },
      fail(message: string): void {
        patchState(store, { error: message });
      },
      showRange(range: AsamCalendarRange): void {
        patchState(store, { range });
        void load();
      },
      filterBy(filters: InterviewFilters): void {
        /* Trocou de processo: os compromissos do anterior saem da tela. */
        if (filters.process !== store.filters().process) patchState(store, { events: [] });
        patchState(store, { filters });
        void load();
      },
      /** Algo foi gravado: avisa e busca de novo. */
      changed(message: string): void {
        flash(message);
        void load();
      },
      reschedule: (id: string, attendanceDate: string) => run(() => service.reschedule(id, attendanceDate), 'Entrevista reagendada.'),
    };
  }),
);

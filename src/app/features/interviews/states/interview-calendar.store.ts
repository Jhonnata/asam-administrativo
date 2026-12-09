import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { AsamCalendarDot, AsamCalendarEvent, AsamCalendarRange } from '../../../shared/components/asam-calendar/asam-calendar.component';
import { ymd } from '../models/interview.dates';
import { toCalendarDots, toCalendarEvent } from '../models/interview.mappers';
import { EMPTY_FILTERS, InterviewData, InterviewFilters } from '../models/interview.models';
import { InterviewService } from '../services/interview.service';

interface InterviewCalendarState {
  /** Agenda da triagem: só busca depois de escolhido o processo. */
  byProcess: boolean;
  range: AsamCalendarRange | null;
  filters: InterviewFilters;
  events: AsamCalendarEvent<InterviewData>[];
  /** Visão de ano: totais por dia, no lugar dos compromissos. */
  dots: Record<string, AsamCalendarDot[]> | null;
  loading: boolean;
  error: string | null;
  notice: string | null;
}

const INITIAL: InterviewCalendarState = {
  byProcess: false, range: null, filters: EMPTY_FILTERS, events: [], dots: null, loading: false, error: null, notice: null,
};

type Params = Record<string, string | number | boolean>;

function toParams(range: AsamCalendarRange, filters: InterviewFilters): Params {
  const { process, step, status, mine, search, tags } = filters;
  const params: Params = { from: ymd(range.from), to: ymd(range.to) };
  if (process) params['selection_process_id'] = process;
  if (step) params['step_id'] = step;
  if (status) params['status'] = status;
  if (mine) params['mine'] = true;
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
        const params = toParams(range, store.filters());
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

    return {
      load,
      flash,
      start(byProcess: boolean): void {
        patchState(store, { byProcess });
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
      async reschedule(id: string, attendanceDate: string): Promise<void> {
        try {
          await service.reschedule(id, attendanceDate);
          flash('Entrevista reagendada.');
          await load();
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
        }
      },
    };
  }),
);

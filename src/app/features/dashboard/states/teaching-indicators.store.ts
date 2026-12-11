import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../core/api-error';
import { apiUrl } from '../../../core/api-url';
import { camelData } from '../../../core/case';
import { MonthSeries, TeachingIndicators, TeachingIndicatorsState } from '../models/teaching-indicators.models';

/** Indicadores de ensino do ano escolhido. */
export const TeachingIndicatorsStore = signalStore(
  withState<TeachingIndicatorsState>({ year: new Date().getFullYear(), data: null, loading: false, error: '', monthSeries: 'started' }),
  withMethods((store, http = inject(HttpClient)) => {
    let requests = 0;

    const load = async (): Promise<void> => {
      const request = ++requests;
      patchState(store, { loading: true, error: '' });
      try {
        const body = await firstValueFrom(http.get<{ data: unknown }>(apiUrl('reports/teaching-indicators'), { params: { year: store.year() } }));
        if (request === requests) patchState(store, { data: camelData<TeachingIndicators>(body), loading: false });
      } catch (error: unknown) {
        if (request === requests) patchState(store, { error: apiErrorMessage(error), loading: false });
      }
    };

    return {
      load,
      setYear(value: number | string | null): void {
        const year = Number(value);
        if (!year || year === store.year()) return;
        patchState(store, { year });
        void load();
      },
      setMonthSeries: (monthSeries: MonthSeries): void => patchState(store, { monthSeries }),
    };
  }),
);

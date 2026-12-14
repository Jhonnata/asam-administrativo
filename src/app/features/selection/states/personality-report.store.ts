import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '@core/models/api-error';
import { PublicId } from '@core/utils/public-id';
import { ApiResource } from '@shared/services/api-resource';
import { PersonalityReport, ReportState } from '../models/personality-report.models';

export const PersonalityReportStore = signalStore(
  withState<ReportState>({ report: null, loading: true, error: null }),
  withMethods((store, api = inject(ApiResource)) => ({
    async load(processId: PublicId, number: string, test: string): Promise<void> {
      patchState(store, { loading: true, error: null });
      try {
        const report = await api.get<PersonalityReport>(`selection-processes/${processId}/subscribers/${number}/personality-tests/${test}`);
        patchState(store, { report, loading: false });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error), loading: false });
      }
    },
  })),
);

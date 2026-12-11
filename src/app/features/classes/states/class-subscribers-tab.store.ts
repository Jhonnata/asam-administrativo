import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { QueryValue } from '../../../core/v2-table';
import { ApiResource } from '../../../shared/services/api-resource';
import { exportNameTags } from '../class-name-tags';
import { ClassSubscribersTabState, Row } from '../models/class-subscribers-tab.models';

/** Filtro, avisos e crachás da aba "Matriculados". */
export const ClassSubscribersTabStore = signalStore(
  withState<ClassSubscribersTabState>({ showConcluded: false, notice: null, error: null, badging: false }),
  withComputed(({ showConcluded }) => ({
    params: computed<Record<string, QueryValue>>(() => (showConcluded() ? { include_concluded: 1 } : {} as Record<string, QueryValue>)),
  })),
  withMethods((store, api = inject(ApiResource)) => ({
    setShowConcluded: (showConcluded: boolean): void => patchState(store, { showConcluded }),
    setNotice: (notice: string): void => patchState(store, { notice }),

    async generateBadges(classId: string, className: string): Promise<void> {
      patchState(store, { badging: true, error: null, notice: null });
      try {
        const rows = await api.get<Row[]>(`classes/${classId}/subscribers`, { all: 1 });
        if (!rows.length) throw new Error('Nenhum aprendiz matriculado nesta turma.');
        exportNameTags(rows, className, `crachas-${classId}.pdf`);
        patchState(store, { notice: `${rows.length} crachá(s) gerado(s).` });
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      } finally {
        patchState(store, { badging: false });
      }
    },
  })),
);

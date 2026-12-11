import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../core/api-error';
import { apiUrl } from '../../../core/api-url';
import { downloadXlsx, printPdf } from '../../../shared/utils/table-export';
import { TeacherClassRow, TeacherClassesState } from '../models/teacher-classes-page.models';

/** Excel e PDF de "Minhas turmas", com todas as páginas da aba aberta (o legado exportava "all"). */
export const TeacherClassesStore = signalStore(
  withState<TeacherClassesState>({ exporting: null, error: null }),
  withMethods((store, http = inject(HttpClient)) => ({
    async export(format: 'xlsx' | 'pdf', params: Record<string, number>, title: string): Promise<void> {
      patchState(store, { exporting: format, error: null });
      try {
        const rows: TeacherClassRow[] = [];
        for (let page = 1; page <= 200; page++) {
          const body = await firstValueFrom(http.get<{ data: TeacherClassRow[]; meta?: { last_page?: number } }>(apiUrl('classes'), { params: { ...params, page, per_page: 100 } }));
          rows.push(...body.data);
          if (page >= (body.meta?.last_page ?? 1) || !body.data.length) break;
        }
        const table = {
          name: 'cursos', title, headers: ['Turma', 'Identificador', 'Curso'],
          rows: rows.map(row => [`${row.name}${row.day_of_week ? ` - (${row.day_of_week})` : ''}`, row.identifier, row.course_name]),
        };
        if (format === 'xlsx') downloadXlsx(table); else printPdf(table);
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
      } finally {
        patchState(store, { exporting: null });
      }
    },
  })),
);

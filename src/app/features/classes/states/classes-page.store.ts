import { HttpClient } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../core/api-error';
import { apiUrl } from '../../../core/api-url';
import { ApiResource } from '../../../shared/services/api-resource';
import { downloadPersonalityZip } from '../class-exports';
import { classOptionText } from '../class.utils';
import { CLASS_TABS } from '../configs/classes-page.configs';
import { ClassesPageState, Row, Tab } from '../models/classes-page.models';

const INITIAL: ClassesPageState = {
  tab: 'initiation', running: null, notice: null, error: null, pending: null, allClasses: [], classesLoaded: false, personalityOpen: false,
  average: null, days: null, upcomingClass: null, term: '', upcoming: [], loadingUpcoming: false,
};

/** Tela de Turmas: aba aberta, rotinas e jovens próximos de evoluir. */
export const ClassesPageStore = signalStore(
  withState<ClassesPageState>(INITIAL),
  withComputed(({ tab, term, upcoming }) => ({
    current: computed(() => CLASS_TABS.find(item => item.id === tab())!),
    upcomingRows: computed(() => {
      const wanted = term().trim().toLowerCase();
      return wanted ? upcoming().filter(row => `${row['name']} ${row['cpf']} ${row['class_name']} ${row['evolute_to']}`.toLowerCase().includes(wanted)) : upcoming();
    }),
  })),
  withMethods((store, api = inject(ApiResource), http = inject(HttpClient)) => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const loadClasses = async (): Promise<void> => {
      if (store.classesLoaded()) return;
      patchState(store, { classesLoaded: true });
      try {
        const rows = await api.all<Row>('classes', {});
        patchState(store, { allClasses: rows.map(row => ({ id: row['id'], text: `[${row['id']}] ${classOptionText(row)}` })) });
      } catch (error: unknown) {
        patchState(store, { classesLoaded: false, error: apiErrorMessage(error) });
      }
    };

    /** Como o formulário do legado, que recarregava a tabela a cada mudança; aqui espera parar de digitar. */
    const loadUpcoming = (): void => {
      clearTimeout(timer);
      patchState(store, { loadingUpcoming: true });
      timer = setTimeout(async () => {
        const params: Record<string, string | number> = {};
        const average = store.average();
        const days = store.days();
        const classId = store.upcomingClass();
        if (average !== null && average !== '') params['average'] = Number(average);
        if (days !== null && days !== '') params['days'] = Number(days);
        if (classId) params['class_id'] = classId;
        try {
          patchState(store, { upcoming: await api.get<Row[]>('classes/promotions/upcoming', params) });
        } catch (error: unknown) {
          patchState(store, { error: apiErrorMessage(error) });
        } finally {
          patchState(store, { loadingUpcoming: false });
        }
      }, 300);
    };

    const run = async (running: string, action: () => Promise<string>): Promise<boolean> => {
      patchState(store, { running, notice: null, error: null });
      try {
        patchState(store, { notice: await action() });
        return true;
      } catch (error: unknown) {
        patchState(store, { error: apiErrorMessage(error) });
        return false;
      } finally {
        patchState(store, { running: null });
      }
    };

    return {
      setNotice: (notice: string): void => patchState(store, { notice }),
      closePending: (): void => patchState(store, { pending: null }),
      closePersonality: (): void => patchState(store, { personalityOpen: false }),
      setTerm: (term: string): void => patchState(store, { term }),

      /** Filtros dos jovens próximos de evoluir: cada mudança busca de novo. */
      setFilter(filter: Partial<Pick<ClassesPageState, 'average' | 'days' | 'upcomingClass'>>): void {
        patchState(store, filter);
        loadUpcoming();
      },

      select(tab: Tab): void {
        patchState(store, { tab, notice: null, error: null });
        if (tab === 'apprentices') {
          void loadClasses();
          loadUpcoming();
        }
      },

      open: (tab: Tab): void => patchState(store, { tab }),

      togglePersonality(): void {
        patchState(store, { personalityOpen: !store.personalityOpen() });
        if (store.personalityOpen()) void loadClasses();
      },

      /** "Atualizar Situação Aprendizes": a rotina do banco; os aprendizes sem atualização aparecem numa tabela. */
      updateStatus: () => run('status', async () => {
        const result = await api.create<{ result_sets: Row[][] }>('classes/status-sync', {});
        const rows = (result.result_sets ?? []).find(set => set.length && 'apprenticeId' in set[0]) ?? [];
        patchState(store, { pending: rows.length ? rows : null });
        return rows.length ? `Atualização de status das turmas executada. ${rows.length} aprendiz(es) sem atualização.` : 'Atualização de status das turmas executada. Nenhum aprendiz pendente de verificação.';
      }),

      /** "Evoluir Aprendizes": conclui e promove para o grupo seguinte. */
      evolute: () => run('evolute', async () => {
        const result = await api.create<{ concluded: number; apprentices: Row[] }>('classes/promotions', {});
        const promoted = (result.apprentices ?? []).filter(row => row['outcome'] === 'promoted').length;
        return `Evolução executada: ${result.concluded ?? 0} matrícula(s) concluída(s) e ${promoted} aprendiz(es) evoluído(s).`;
      }),

      personalityZip: (classId: string) => run('personality', () => downloadPersonalityZip(async () => {
        const response = await firstValueFrom(http.get<{ data: Row[]; meta?: { active_apprentices?: number } }>(apiUrl(`classes/${classId}/personality-attempts/export`)));
        return { items: response.data ?? [], active: Number(response.meta?.active_apprentices ?? 0) };
      }, classId)),
    };
  }),
);

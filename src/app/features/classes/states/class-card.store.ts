import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { CARD_PATH, CardKind, ClassCard } from '../models/class-card.models';
import { PublicId } from '../../../core/public-id';

interface SubscriberOption { id: number; name: string; cpf: string }

interface ClassCardState {
  card: ClassCard | null;
  subscribers: SubscriberOption[];
  loading: boolean;
  error: string | null;
  saving: boolean;
  notice: string | null;
}

/** Estado das páginas de boletim e de desempenho do aprendiz numa turma. */
export const ClassCardStore = signalStore(
  withState<ClassCardState>({ card: null, subscribers: [], loading: false, error: null, saving: false, notice: null }),
  withComputed(state => ({
    /** Posição do aprendiz na lista da turma, para "anterior" e "próximo". */
    neighbours: computed(() => {
      const list = state.subscribers();
      const index = list.findIndex(item => item.id === state.card()?.apprentice.id);
      return { previous: index > 0 ? list[index - 1] : null, next: index >= 0 && index < list.length - 1 ? list[index + 1] : null };
    }),
  })),
  withMethods((store, api = inject(ApiResource)) => ({
    async load(classId: PublicId, apprenticeId: number, kind: CardKind): Promise<void> {
      patchState(store, { loading: true, error: null, card: null, notice: null });
      try {
        patchState(store, { card: await api.get<ClassCard>(`classes/${classId}/subscribers/${apprenticeId}/${CARD_PATH[kind]}`), loading: false });
      } catch (error: unknown) {
        patchState(store, { loading: false, error: apiErrorMessage(error, 'Não foi possível carregar os dados do aprendiz.') });
      }
      if (!store.subscribers().length) void this.loadSubscribers(classId);
    },

    /** Aprendizes da turma, para trocar de aprendiz sem voltar à turma. */
    async loadSubscribers(classId: PublicId): Promise<void> {
      try {
        const rows = await api.get<Record<string, any>[]>(`classes/${classId}/subscribers`, { all: 1 });
        patchState(store, { subscribers: rows.map(row => ({ id: Number(row['apprentice']?.id), name: String(row['apprentice']?.name ?? ''), cpf: String(row['apprentice']?.cpf ?? '') })).filter(item => item.id) });
      } catch {
        patchState(store, { subscribers: [] });
      }
    },

    /** Descrição de desempenho do aprendiz na turma (texto livre; vazio limpa). */
    async saveDescription(classId: PublicId, apprenticeId: number, text: string): Promise<boolean> {
      patchState(store, { saving: true, error: null, notice: null });
      try {
        await api.patch(`classes/${classId}/subscribers/${apprenticeId}`, { performance_description: text.trim() === '' ? null : text.trim() });
        const card = store.card();
        patchState(store, { saving: false, notice: 'Descrição salva.', card: card ? { ...card, performance_description: text.trim() === '' ? null : text.trim() } : card });
        return true;
      } catch (error: unknown) {
        patchState(store, { saving: false, error: apiErrorMessage(error, 'Não foi possível salvar a descrição.') });
        return false;
      }
    },

    clearNotice(): void { patchState(store, { notice: null }); },
  })),
);

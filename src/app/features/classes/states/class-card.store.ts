import { HttpClient } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage } from '../../../core/api-error';
import { ApiResource } from '../../../shared/services/api-resource';
import { printApprenticeRecord } from '../../apprentices/models/apprentice-record';
import { CARD_PATH, CardKind, ClassCard } from '../models/class-card.models';
import { PublicId } from '../../../core/public-id';
import { ClassCardState } from '../models/class-card.models';

/** Estado das páginas de boletim e de desempenho do aprendiz numa turma. */
export const ClassCardStore = signalStore(
  withState<ClassCardState>({ card: null, subscribers: [], loading: false, error: null, saving: false, notice: null, recording: false, recordError: null }),
  withComputed(state => ({
    /** Posição do aprendiz na lista da turma, para "anterior" e "próximo". */
    neighbours: computed(() => {
      const list = state.subscribers();
      const current = String(state.card()?.apprentice.id ?? '');
      const index = list.findIndex(item => item.id === current);
      return { previous: index > 0 ? list[index - 1] : null, next: index >= 0 && index < list.length - 1 ? list[index + 1] : null };
    }),
  })),
  withMethods((store, api = inject(ApiResource), http = inject(HttpClient)) => ({
    async load(classId: PublicId, apprenticeId: PublicId, kind: CardKind): Promise<void> {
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
        patchState(store, { subscribers: rows.map(row => ({ id: String(row['apprentice']?.id ?? ''), name: String(row['apprentice']?.name ?? ''), cpf: String(row['apprentice']?.cpf ?? '') })).filter(item => item.id) });
      } catch {
        patchState(store, { subscribers: [] });
      }
    },

    /** Descrição de desempenho do aprendiz na turma (texto livre; vazio limpa). */
    async saveDescription(classId: PublicId, apprenticeId: PublicId, text: string): Promise<boolean> {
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

    /** Ficha completa do aprendiz para imprimir. */
    async printRecord(apprenticeId: PublicId): Promise<void> {
      patchState(store, { recording: true, recordError: null });
      try {
        await printApprenticeRecord(http, apprenticeId);
      } catch (error: unknown) {
        patchState(store, { recordError: apiErrorMessage(error, 'Não foi possível gerar a ficha.') });
      } finally {
        patchState(store, { recording: false });
      }
    },

    clearNotice(): void { patchState(store, { notice: null }); },
  })),
);

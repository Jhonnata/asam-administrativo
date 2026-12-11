import { CardClassroom } from './class-card.models';

export type Row = Record<string, any>;

export interface SubscriberClassroomsState {
  classId: string;
  apprenticeId: string;
  /** Salas em que o aprendiz está. */
  rooms: CardClassroom[];
  /** Todas as salas da turma. */
  all: Row[];
  loading: boolean;
  saving: boolean;
  error: string | null;
  notice: string | null;
}

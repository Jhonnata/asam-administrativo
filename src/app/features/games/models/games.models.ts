import { PublicId } from '@core/utils/public-id';

export interface RankingEntry { position: number; apprentice_id: PublicId; name: string; avatar: string | null; score: number }

export interface Stage {
  id: PublicId;
  route_id: PublicId;
  order: number | null;
  name: string;
  description: string | null;
  history: string | null;
  help: string | null;
  style: string | null;
  quiz: { id: PublicId; name: string } | null;
  canvas: { id: PublicId; name: string } | null;
  published: boolean;
  activated: boolean;
  /** Já foi jogado: o servidor não deixa trocar o conteúdo. */
  locked: boolean;
}

export interface GameRoute { id: PublicId; name: string; description: string | null; timeout: string | null; published: boolean; activated: boolean; stages: Stage[] }

export interface RouteValue { name: string; description: string; timeout: string; published: boolean; activated: boolean }

export interface StageValue { name: string; order: number | null; style: string; quizId: PublicId | null; canvasId: PublicId | null; description: string; history: string; help: string; published: boolean; activated: boolean }

export interface Option { id: PublicId; text: string }

export interface Participant {
  apprentice: { id: PublicId; name: string };
  performed_at: string | null;
  finished: boolean;
  score: number;
  pending_review: number;
}

export interface GivenAnswer { uuid: string; description: string | null; is_correct: boolean | null; text: string | null; grade: number | null; note: string | null }

export interface ReviewQuestion { question_id: PublicId; name: string; open: boolean; points: number; score: number; answers: GivenAnswer[] }

export interface Review { apprentice: { id: PublicId; name: string }; score: number; pending_review: number; questions: ReviewQuestion[] }

export interface Work {
  uuid: string;
  apprentice: { id: PublicId; name: string };
  game: { id: PublicId; name: string } | null;
  editable: boolean;
  finished: boolean;
  updated_at: string | null;
  score: number;
}

export interface GameState { id: string; name: string; routes: GameRoute[]; ranking: RankingEntry[]; quizzes: Option[]; canvases: Option[]; loading: boolean; saving: boolean; formError: string | null; notice: string | null; error: string | null }

export interface QuizResultsState { id: string; name: string; participants: Participant[]; ranking: RankingEntry[]; review: Review | null; loading: boolean; reviewing: boolean; saving: boolean; error: string | null; reviewError: string | null }

export interface CanvasWorksState { id: string; name: string; points: number; works: Work[]; term: string; loading: boolean; saving: boolean; error: string | null; formError: string | null }

import { CrudOption } from '@shared/crud/models/crud.models';

export interface DraftQuestion { key: number; questionId: number | null; score: string; timeout: string; published: boolean }

export interface TestQuestionsPanelState { options: CrudOption[]; version: number; saving: boolean; error: string | null; notice: string | null }

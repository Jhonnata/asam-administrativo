import { PublicId } from '@core/utils/public-id';
import { CrudOption } from '@shared/crud/models/crud.models';

export interface TestQuestion { question_id: PublicId; order: number | null; description: string; activated: boolean }

export interface TestQuestionsState {
  testId: string;
  questions: TestQuestion[];
  options: CrudOption[];
  loading: boolean;
  saving: boolean;
  error: string | null;
  notice: string | null;
}

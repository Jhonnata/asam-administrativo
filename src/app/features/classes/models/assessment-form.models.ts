import { CrudOption } from '@shared/crud/models/crud.models';

export type Row = Record<string, any>;

export interface AssessmentFormState { classrooms: CrudOption[]; tests: CrudOption[]; saving: boolean; error: string | null }

import { CrudOption } from '@shared/crud/models/crud.models';

export type Row = Record<string, any>;

export interface AttendanceSheetFormState { lessons: CrudOption[]; classrooms: CrudOption[]; saving: boolean; error: string | null }

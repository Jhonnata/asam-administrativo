import { CrudOption } from '@shared/crud/models/crud.models';

export type Row = Record<string, any>;

export interface ClassCloneState { options: CrudOption[]; saving: boolean; error: string | null }

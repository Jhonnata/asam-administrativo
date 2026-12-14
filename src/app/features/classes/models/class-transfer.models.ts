import { CrudOption } from '@shared/crud/models/crud.models';

export type Row = Record<string, any>;

export interface ClassTransferState { apprentices: CrudOption[]; classes: CrudOption[]; saving: boolean; error: string | null }

export type Row = Record<string, any>;

export interface CarometroState { people: Row[]; loading: boolean; error: string | null; term: string; size: number; page: number }

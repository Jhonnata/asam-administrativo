export type Row = Record<string, any>;

export type Get = <T>(path: string, params?: Record<string, string | number>) => Promise<T>;

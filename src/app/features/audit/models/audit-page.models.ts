export interface AuditField { name: string; before: string | null; after: string | null; before_state: string | null; after_state: string | null; masked: boolean }

export interface AuditEvent {
  id: number; action: string; module: string | null; table: string | null; record_id: string | null; origin: string | null; legacy: boolean;
  user: { id: number | null; name: string | null }; occurred_at_local: string; fields: AuditField[];
}

export interface Page { data: AuditEvent[]; meta?: { total?: number; last_page?: number } }

/** Uma linha da tabela: um campo do evento (o legado listava por campo); a primeira linha do evento leva as células dele. */
export interface Line { event: AuditEvent; field: AuditField | null; first: boolean; span: number }

export type Filters = Record<'from_day' | 'from_time' | 'to_day' | 'to_time' | 'user' | 'module' | 'record' | 'action' | 'field' | 'origin' | 'q' | 'table', string>;

export interface AuditState {
  events: AuditEvent[];
  total: number;
  page: number;
  perPage: number;
  /** Filtros aplicados, no formato da API. */
  params: Record<string, string>;
  loading: boolean;
  error: string | null;
}

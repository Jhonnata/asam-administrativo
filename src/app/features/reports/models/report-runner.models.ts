export interface Widget { type: string; field?: string; field1?: string; field2?: string; label?: string; title?: string; name?: string; required?: boolean; data?: { id: string | number; text: string }[] }

export interface ReportColumn { key: string; title: string }

export interface ReportState {
  id: string | null;
  report: Record<string, any> | null;
  /** Valores dos filtros, por campo. */
  values: Record<string, string>;
  /** Colunas marcadas para a planilha. */
  selected: string[];
  busy: boolean;
  error: string | null;
}

export interface FilterChange { field: string; value: unknown }

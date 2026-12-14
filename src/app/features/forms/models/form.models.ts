export type FieldType = 'text' | 'paragraph' | 'number' | 'date' | 'time' | 'scale' | 'select' | 'multiselect' | 'file' | 'auto';

export interface FormField {
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  options: string[];
  source: string | null;
  help?: string;
  /** Último ponto da escala linear (começa em 1). */
  max?: number;
}

/** Pergunta enquanto é montada: as opções são um texto, uma por linha. */
export interface FormQuestion {
  id: number;
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  options: string;
  source: string | null;
  help: string;
  max: number;
}

export interface FormTemplate {
  id: string;
  name: string;
  description: string | null;
  status: 'draft' | 'published' | 'archived';
  requires_approval: boolean;
  allow_correction: boolean;
  fields: FormField[];
}

export interface AnswerVersion {
  version: number;
  status: string;
  answers: Record<string, unknown>;
  auto_values: Record<string, string | null> | null;
  submitted_at: string | null;
  decided_by_name: string | null;
  decided_at: string | null;
  decision_note: string | null;
  attachments: { id: number; field: string; name: string; url: string }[];
}

export interface FormAnswer {
  id: number;
  status: string;
  apprentice: { id: string; name: string; cpf: string | null };
  template: { name: string; requires_approval: boolean };
  fields: FormField[];
  auto_values: Record<string, string | null>;
  versions: AnswerVersion[];
}

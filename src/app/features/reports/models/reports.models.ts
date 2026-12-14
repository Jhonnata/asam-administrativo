import { PublicId } from '@core/utils/public-id';
import { StatusFilter } from '@shared/components/status-filter/status-filter.component';

export interface Report {
  id: PublicId;
  name: string;
  description: string | null;
  activated: boolean;
  /** Códigos dos perfis que enxergam; vazio = todos. */
  profiles: string[];
  created_at: string | null;
  updated_at: string | null;
  deleted_at?: string | null;
  definition?: Record<string, unknown> | null;
  [key: string]: unknown;
}

export interface ReportValue { name: string; description: string; profiles: string[]; definition: string }

export interface ReportCheck { valid: boolean; errors: Record<string, string[]>; sql: string | null }

export interface ReportEditorState {
  loading: boolean;
  value: ReportValue;
  saving: boolean;
  error: string | null;
  /** Problemas da definição, um por linha. */
  problems: string[];
  checked: boolean;
}

export interface ReportsState {
  tab: 'cards' | 'register';
  status: StatusFilter;
  cards: Report[];
  loading: boolean;
  profiles: { id: string; text: string }[];
  editor: ReportEditorState;
  sql: { loading: boolean; sql: string; bindings: unknown[]; error: string | null };
  notice: string | null;
  error: string | null;
  version: number;
}

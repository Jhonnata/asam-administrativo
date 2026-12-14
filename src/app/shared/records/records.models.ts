import { StatusFilter } from '@shared/components/status-filter/status-filter.component';

export type ExportFormat = 'xlsx' | 'pdf';

/** Situação escolhida e exportação em andamento de uma lista de cadastro. */
export interface RecordsState {
  status: StatusFilter;
  exporting: ExportFormat | null;
}

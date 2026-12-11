import { StatusFilter } from '../../../shared/components/status-filter/status-filter.component';
import { CrudOption } from './crud.models';

export interface CrudTableState {
  status: StatusFilter;
  notice: string | null;
  error: string | null;
  filterValues: Record<string, string | number>;
  filterOptions: Record<string, CrudOption[]>;
  exporting: 'xlsx' | 'pdf' | null;
}

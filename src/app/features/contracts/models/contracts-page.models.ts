export interface ContractFilters {
  classMode: 'all' | 'current';
  class: string | null;
  periodField: 'both' | 'start' | 'end';
  periodFrom: string;
  periodTo: string;
  status: string | null;
  payroll: string | null;
}

export type PeriodPreset = 'current' | 'previous' | 'week';

export interface ContractsState {
  tab: 'general' | 'import';
  filters: ContractFilters;
  filtersOpen: boolean;
  /** `null` enquanto a lista do filtro não foi buscada. */
  classes: { id: string; text: string }[] | null;
  /** Rotina em execução. */
  running: string | null;
  notice: string | null;
  error: string | null;
  /** Sobe quando uma rotina muda contratos, para a tabela recarregar. */
  version: number;
}

export interface FilterPatch<K extends keyof ContractFilters = keyof ContractFilters> { key: K; value: ContractFilters[K] | null }

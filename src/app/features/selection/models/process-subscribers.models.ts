import { ProcessStep } from './subscriber-actions.models';
import { ApplicantDetails, Subscriber, SubscriberActivity } from './subscriber-profile.models';

export const SORT_FIELDS = ['name', 'cpf', 'gender', 'birthdate', 'number', 'enrolled_at'] as const;

export type SortField = (typeof SORT_FIELDS)[number];

export interface OverviewStep extends ProcessStep { executed: boolean; subscribers?: { waiting: number; approved: number } }

export interface Overview { steps: OverviewStep[]; current_step: OverviewStep | null; subscribers: { total: number; male: number; female: number; lgbt: number } }

export type View = { kind: 'all'; gender: string | null } | { kind: 'waiting' | 'approved'; step: OverviewStep };

export interface Page { data: Subscriber[]; meta?: { total?: number; last_page?: number } }

export interface SubscribersState {
  processId: string;
  record: Record<string, any> | null;
  overview: Overview | null;
  /** Aguardando e selecionados por etapa. */
  counts: Record<number, { waiting: number; approved: number }>;
  view: View;
  scope: string;
  /** Última busca e ordem pedidas pela tabela (a exportação usa as mesmas). */
  query: string;
  order: { sort: SortField; direction: 'asc' | 'desc' } | null;
  /** Cadastro do candidato aberto pelo olho ("Visualizar"). */
  person: ApplicantDetails | null;
  /** Atividades das entrevistas do inscrito aberto pelo selo da agenda; null enquanto carrega. */
  interviewActivities: SubscriberActivity[] | null;
  rows: Subscriber[];
  /** Muda quando a tabela precisa buscar de novo. */
  revision: number;
  selected: Set<string>;
  error: string | null;
  notice: string | null;
  exporting: 'xlsx' | 'pdf' | null;
}

/** O que a tabela pede ao carregar. */
export interface GridRequest { page: number; pageSize: number; filter: string; sort?: { field: string; direction: 'asc' | 'desc' } | null }

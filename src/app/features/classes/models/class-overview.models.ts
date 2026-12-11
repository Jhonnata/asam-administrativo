/** Turma como `GET classes/{id}` devolve (campos usados pelo overview; o resto passa adiante para as abas). */
export interface ClassRecord {
  id: number;
  name: string;
  course_name?: string | null;
  day_of_week?: string | null;
  status?: string | null;
  started_at?: string | null;
  ended_at?: string | null;
  ambiance?: boolean;
  only_with_contract?: boolean;
  classrooms?: { id: number; subject_name: string; employee_name?: string | null; workload?: number | null }[];
  [field: string]: unknown;
}

/** Abas do overview, na ordem do legado; `module` é a permissão exigida além de ver turmas. */
export type ClassOverviewTabKey = 'subscribers' | 'sheets' | 'exams' | 'personality' | 'carometro' | 'initiation';

export interface ClassOverviewTab {
  key: ClassOverviewTabKey;
  label: string;
  module?: string;
  /** Não aparece para o professor. */
  staffOnly?: boolean;
}

export const CLASS_OVERVIEW_TABS: ClassOverviewTab[] = [
  { key: 'subscribers', label: 'Matriculados' },
  { key: 'sheets', label: 'Listas de Presença' },
  { key: 'exams', label: 'Avaliações' },
  { key: 'personality', label: 'Interesses', module: 'personality-tests', staffOnly: true },
  { key: 'carometro', label: 'Carômetro' },
  { key: 'initiation', label: 'Iniciação', staffOnly: true },
];

/**
 * Tabelas do overview da turma (Classes/Views/overview.php), definidas localmente; as abas acrescentam ações de linha.
 */

export type Row = Record<string, any>;

export interface ClassOverviewState {
  record: ClassRecord | null;
  error: string | null;
  /** Muda a cada recarga, para as abas refazerem as buscas depois de uma ação (ex.: transferir). */
  version: number;
}

export interface LinkedTest { id: number; uuid: string; name: string }

export interface Step { step_id: number; order: number | null; name: string; description: string | null; executed: boolean; executed_at: string | null; knowledge_tests?: LinkedTest[]; personality_tests?: LinkedTest[] }

export type TestKind = 'knowledge' | 'personality';

export interface TestOption { id: number; text: string }

export interface Counts { total: number; male: number; female: number; lgbt: number }

export interface Overview {
  steps: Step[];
  current_step: Step | null;
  next_step: Step | null;
  subscribers: Counts & { in_current_step: number };
  available: Counts;
  has_enrollments: boolean;
  process?: Record<string, unknown>;
}

export interface OverviewState {
  admissionDescription: string | null;
  id: string;
  record: Record<string, any> | null;
  data: Overview | null;
  error: string | null;
  notice: string | null;
  saving: boolean;
  copied: boolean;
  /** Etapa que está recebendo um teste. */
  linking: { step: number; kind: TestKind } | null;
  testOptions: TestOption[];
}

/** Resultado de finalizar o processo com a criação dos aprendizes. */
export interface Finalized {
  succeeded: number;
  failed: number;
  results: { number: string; ok: boolean; apprentice_id: string | null; message: string | null }[];
}

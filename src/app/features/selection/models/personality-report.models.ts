/** Relatório detalhado do Big Five ou do MBTI de um inscrito, como a API devolve. */
export interface FactorScore {
  key: string; name: string; short: string; about: string;
  /** De 1 a 5. */
  score: number;
  level: 'low' | 'medium' | 'high';
  meaning: string; message: string | null;
  /** Nulos quando há poucos candidatos para comparar. */
  group_average: number | null; above_percent: number | null;
}

export interface Pole { letter: string; name: string; text: string; percent: number; group_percent: number | null }

export interface Axis { key: string; name: string; poles: [Pole, Pole]; preferred: string; clarity: 'balanced' | 'slight' | 'clear' | 'strong' }

export interface TypeTotal { code: string; name: string; family: string; total: number }

export interface Interpretation {
  /** `ai` fica reservado para quando a leitura vier de um modelo de IA. */
  source: 'catalog' | 'ai';
  title: string; summary: string; strengths: string[]; attention: string[]; interview_questions: string[];
  work_style: string | null; communication: string | null; environment: string | null; roles: string[];
}

export interface ReportAnswer { order: number; question: string; answer: string | null; score: number; dimension: string }

export interface PersonalityReport {
  test: { uuid: string; name: string; type: 'BigFive' | 'MBTI' };
  candidate: { number: string; name: string };
  completed_at: string | null;
  /** Respondido numa versão do teste com perguntas erradas, já substituída. */
  outdated: boolean;
  code: string | null;
  /** `FactorScore[]` no Big Five, `Axis[]` no MBTI. */
  dimensions: FactorScore[] | Axis[];
  group: { size: number; compared: boolean; types: TypeTotal[] };
  interpretation: Interpretation;
  answers: ReportAnswer[];
}

export interface ReportState { report: PersonalityReport | null; loading: boolean; error: string | null }

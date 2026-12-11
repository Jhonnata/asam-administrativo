export interface Classification { id: number; name: string; abbreviation: string; performance: number }

export interface CourseSubject { id: number; name: string; description: string | null; workload: number | null; classifications: Classification[] }

export interface Option { id: number; name: string; abbreviation?: string }

export type Mode = { kind: 'new'; subject: CourseSubject } | { kind: 'existing'; subject: CourseSubject } | { kind: 'list'; subject: CourseSubject };

export interface CourseSubjectsState {
  courseId: string;
  subjects: CourseSubject[];
  allSubjects: Option[];
  classifications: Option[];
  loading: boolean;
  busy: boolean;
  error: string;
  formError: string;
  /** Painel de classificação aberto. */
  mode: Mode | null;
}

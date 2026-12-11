import { PublicId } from '../../../core/public-id';

export interface Classroom {
  classroom_id: PublicId; subject_name: string; approved: boolean | null; average: number; performance: number;
  concept: { name: string; abbreviation: string } | null; average_attended: number; average_absent: number;
}

export interface Performance {
  class: { id: number; name: string; course_name: string | null; course_hours: number | null; started_at: string | null; ended_at: string | null };
  enrollment: { status: string | null; concluded: boolean; issued_certificate: boolean; issued_certificate_at: string | null };
  frequency: { total_sheets: number; average_attended: number; workload_hours: number };
  classrooms: Classroom[];
}

export interface CourseCard { classId: PublicId; className: string; loading: boolean; error: string; data: Performance | null; performance: number; average: number; open: boolean }

export interface Attempt { id: number; status: string; test: { id: number; name: string }; created_at: string | null; completed_at: string | null }

export interface CoursesState {
  apprenticeId: string;
  cards: CourseCard[];
  attempts: Attempt[];
  attemptsLoading: boolean;
  /** Testes de personalidade que podem ser aplicados. */
  tests: { id: number; text: string }[];
  applying: boolean;
  attemptError: string;
  attemptNotice: string;
}

import { PublicId } from '../../../core/public-id';

export interface Option { id: PublicId; name: string }

export interface CourseSubject { id: number; name: string }

export interface Room { employee: number | null; workload: string; lessons: number[] }

export interface ClassGroupFormOptions {
  courses: Option[];
  educators: Option[];
  lessons: Option[];
  /** Grupos para os quais este pode evoluir. */
  groups: Option[];
  /** Atividades do curso escolhido. */
  subjects: CourseSubject[];
}

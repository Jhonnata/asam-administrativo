export interface Option { id: number; name: string }

export interface CourseFormOptions {
  modalities: Option[];
  certificates: Option[];
  subjects: Option[];
  /** Cursos para os quais este pode evoluir. */
  nextCourses: Option[];
}

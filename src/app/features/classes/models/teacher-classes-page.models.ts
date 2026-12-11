export type TeacherTab = 'initial' | 'continuing' | 'professional';

export interface TeacherClassRow { name: string; identifier: string | null; course_name: string | null; day_of_week: string | null }

export interface TeacherClassesState { exporting: 'xlsx' | 'pdf' | null; error: string | null }

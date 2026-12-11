export type Row = Record<string, any>;

export interface Totals { classrooms: number; exams: number; attendance_sheets: number; upcoming_attendance_sheets: number; subscribers: { total: number; female: number; male: number; others: number } }

export interface ClassOverviewPanelState { totals: Totals | null; notice: string | null; error: string | null; running: string | null }

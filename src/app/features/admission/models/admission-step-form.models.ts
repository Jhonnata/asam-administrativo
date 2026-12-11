export interface AdmissionStep { step_id: number; order: number | null; name: string; icon: string | null; description: string | null }

export interface StepFormValue { name: string; icon: string; description: string; order: number }

/** Dados de `classes/{id}/subscribers/{apprentice}/certificate`. */
export interface CertificateData {
  apprentice: { id: number; name: string; social_name: string | null; ra: string | null };
  class: { id: number; name: string };
  course: { id: number | null; name: string | null; duration: number | null };
  template: { id: number; name: string; text: string | null; position: string | null; image_url: string | null } | null;
  period: { started_at: string | null; ended_at: string | null };
  workload: { planned_hours: number | null; done_hours: number; percent: number | null };
  subjects: { name: string; planned_hours: number | null; done_hours: number | null; percent: number | null }[];
  enrollment: { issued_certificate: boolean; issued_certificate_at: string | null };
  issued_count: number;
  warnings: { code: string; message: string }[];
}

export interface CertificateForm {
  name: string; course: string; startedAt: string; endedAt: string;
  duration: string; workload: string; percent: string; text: string; position: 'left' | 'center' | 'right';
}

export interface CertificateIssueState { data: CertificateData | null; loading: boolean; saving: boolean; error: string; notice: string }

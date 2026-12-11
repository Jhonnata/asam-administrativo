import { PublicId } from '../../../core/public-id';
export interface ResumeExperience { position: string; company: string; period: string; description: string }
export interface ResumeAcademic { level: string; course: string; institution: string; year: string; description: string }
export interface ResumeCourse { name: string; institution: string; year: string; hours: string }
export interface ResumeData {
  personal: { fullName: string; email: string; phone: string; address: string; jobTitle: string };
  summary: string;
  experiences: ResumeExperience[];
  education: { academic: ResumeAcademic[]; courses: ResumeCourse[] };
  skills: string[];
  additionalInfo: string;
}
export interface ApprenticeResume {
  id?: PublicId;
  apprenticeId: PublicId;
  apprenticeName: string;
  selectedTheme: string;
  selectedTemplate: string;
  data: ResumeData;
  exists?: boolean;
}
export const emptyResumeData = (): ResumeData => ({
  personal: { fullName: '', email: '', phone: '', address: '', jobTitle: '' },
  summary: '', experiences: [], education: { academic: [], courses: [] }, skills: [], additionalInfo: '',
});

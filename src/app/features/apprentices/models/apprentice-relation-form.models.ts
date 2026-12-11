export type RelationKind = 'contracts' | 'schools' | 'contacts' | 'activities' | 'occurrences';

export type Row = Record<string, unknown>;

export interface Option { id: string | number; text: string }

export interface RelationFormState {
  saving: boolean;
  error: string;
  partners: Row[];
  classes: Row[];
  schools: Row[];
  educations: Row[];
  sheets: Option[];
  classrooms: Row[];
  pendencyOptions: Option[];
}

export type ApiRecord = Record<string, unknown>;

export interface Option { id: string; text: string }

export type ListField = 'interestArea' | 'studyArea' | 'weekendAvailability' | 'benefit' | 'socialImpact';

export type FlagField = 'lgbt' | 'disability' | 'healthProblems' | 'easyAccess';

export interface ZipAddress { erro?: boolean; logradouro?: string; bairro?: string; complemento?: string; uf?: string; localidade?: string }

export interface ApprenticeFormState {
  saving: boolean;
  saved: boolean;
  message: string;
  cepMessage: string;
  /** Escolaridades ativas (do aprendiz e do chefe da família). */
  educations: { id: number; name: string }[];
  maritalStatuses: { id: string; name: string }[];
  states: { abbreviation: string; name: string }[];
  cities: { name: string }[];
}

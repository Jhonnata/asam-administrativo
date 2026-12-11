import { ListField, Option } from '../models/apprentice-form-page.models';

const options = (...values: string[]): Option[] => values.map(value => ({ id: value, text: value }));

/** Campos que a v2 recebe como lista (no legado, select2 com vários valores). */
export const LIST_FIELDS = ['interestArea', 'studyArea', 'weekendAvailability', 'benefit', 'socialImpact'] as const;
export const INTEGER_FIELDS = ['numberOfPeople', 'educationHeadFamily'];
export const BOOLEAN_FIELDS = ['medicalInsurance', 'garbageCollection', 'sewerageSystem'];
/** Campos com marcador + texto no legado ("Possui deficiência?" etc.): sem marcar, vão vazios. */
export const FLAG_FIELDS = ['lgbt', 'disability', 'healthProblems', 'easyAccess'] as const;

// Listas do legado (apprentice.edit-aside.js)
export const GENDERS = [{ id: 'F', text: 'Feminino' }, { id: 'M', text: 'Masculino' }, { id: 'O', text: 'Outros' }];
export const BIRTH_GENDERS = [{ id: 'F', text: 'Feminino' }, { id: 'M', text: 'Masculino' }];
export const RACES = options('Amarelo', 'Branco', 'Indígena', 'Pardo', 'Preto');
export const YES_NO = [{ id: 'true', text: 'Sim' }, { id: 'false', text: 'Não' }];
export const FAMILY_INCOMES = options('Abaixo de 1 Salário mínimo', '1 salário mínimo', '1 a 2 salários mínimos', '2 a 3 salários mínimos', '3 a 4 salários mínimos', '4 a 5 salários mínimos', 'Acima de 5 salários mínimos');
export const HOUSINGS = options('Própria', 'Alugada', 'Financiada', 'Empréstimo');
export const ZONES = options('Zona Sul', 'Zona Lest', 'Zona Oeste', 'Zona Norte', 'Centro');
export const FORWARDINGS = options('SAICA', 'CRAS', 'CREAS', 'MSE', 'SERVIÇOS SOCIOASSISTENCIAL');
/** Opções iniciais de cada lista. */
export const LIST_OPTIONS: Record<ListField, Option[]> = {
  interestArea: options('ADMINISTRATIVO', 'ADMINISTRATIVO E OPERACIONAL', 'OPERACIONAL'),
  studyArea: [],
  weekendAvailability: options('SÁBADO', 'DOMINGO'),
  benefit: options('Bolsa família', 'Ação Jovem', 'Renda Cidadã', 'Renda Mínima', 'PETI'),
  socialImpact: options('Aprendiz', 'Efetivado', 'Formação na ASAM', 'Empregabilidade externa'),
};

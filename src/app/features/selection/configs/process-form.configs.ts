import { TabKey, Values } from '../models/selection-process-form.models';

export const PROCESS_TABS: { key: TabKey; label: string; hint: string }[] = [
  { key: 'basics', label: 'Informações básicas', hint: 'Título e descrição' },
  { key: 'availability', label: 'Disponibilidade', hint: 'Período, público e vagas' },
  { key: 'admission', label: 'Processo de admissão', hint: 'Etapas da triagem' },
  { key: 'texts', label: 'Textos', hint: 'Inscrição e aprovação' },
];

/** Campo da API → aba (para marcar a aba com erro depois de gravar). */
export const FIELD_TAB: Record<string, TabKey> = {
  name: 'basics', description: 'basics',
  started_at: 'availability', ended_at: 'availability', birth_year: 'availability', first_birth_month: 'availability', second_birth_month: 'availability',
  shift: 'availability', allowed_region_ids: 'availability', male_places: 'availability', female_places: 'availability', lgbt_places: 'availability',
  unlimited_places: 'availability', private: 'availability', length: 'availability',
  admission_process_id: 'admission', admissionProcess: 'admission', birthYear: 'availability',
  signup_text: 'texts', approval_text_male: 'texts', approval_text_female: 'texts', approval_text_lgbt: 'texts',
};

export const SHIFTS = [{ id: 'diurno', text: 'Diurno' }, { id: 'matutino', text: 'Matutino' }, { id: 'vespertino', text: 'Vespertino' }, { id: 'noturno', text: 'Noturno' }];

export const EMPTY_PROCESS: Values = {
  name: '', description: '', started_at: '', ended_at: '', length: '',
  birth_mode: 'year', birth_year: '', first_birth_month: '', second_birth_month: '',
  shift: 'diurno', allowed_region_ids: [], unlimited_places: false, male_places: 0, female_places: 0, lgbt_places: 0,
  private: false, activated: true, admission_process_id: null, replace_admission: false,
  signup_text: '', approval_text_male: '', approval_text_female: '', approval_text_lgbt: '',
};

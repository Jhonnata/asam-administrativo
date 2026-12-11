import { FIELD_TAB } from './configs/process-form.configs';
import { TabKey, Values } from './models/selection-process-form.models';

export const plainText = (html: string | null | undefined): string => (html ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

/** Texto rico preenchido: tem letras ou ao menos uma imagem. */
const hasContent = (html: string): boolean => Boolean(plainText(html)) || /<img/i.test(html);

export const totalPlaces = (value: Values): number => value.male_places + value.female_places + value.lgbt_places;

/** Registro da API → valores do formulário. */
export function processValues(row: Record<string, any>): Values {
  const month = (value: unknown) => typeof value === 'string' && value ? value.slice(0, 7) : '';
  const range = !row['birth_year'] && Boolean(row['first_birth_month']);
  return {
    name: row['name'] ?? '', description: row['description'] ?? '', started_at: String(row['started_at'] ?? '').slice(0, 10), ended_at: String(row['ended_at'] ?? '').slice(0, 10),
    length: row['length'] ?? '', birth_mode: range ? 'range' : 'year', birth_year: row['birth_year'] ? String(row['birth_year']) : '',
    first_birth_month: month(row['first_birth_month']), second_birth_month: month(row['second_birth_month']),
    shift: row['shift'] ?? 'diurno', allowed_region_ids: row['allowed_region_ids'] ?? [], unlimited_places: Boolean(row['unlimited_places']),
    male_places: Number(row['male_places'] ?? 0), female_places: Number(row['female_places'] ?? 0), lgbt_places: Number(row['lgbt_places'] ?? 0),
    private: Boolean(row['private']), activated: Boolean(row['activated']), admission_process_id: row['admission_process_id'] ?? null, replace_admission: false,
    signup_text: row['signup_text'] ?? '', approval_text_male: row['approval_text_male'] ?? '', approval_text_female: row['approval_text_female'] ?? '', approval_text_lgbt: row['approval_text_lgbt'] ?? '',
  };
}

/** As mesmas regras do validador do legado (e da API), para avisar antes de enviar. */
export function validateProcess(value: Values, enrolled: boolean, only?: TabKey): Record<string, string> {
  const problems: Record<string, string> = {};
  const name = value.name.trim();
  if (name.length < 3 || name.length > 100) problems['name'] = 'Informe um título de 3 a 100 caracteres.';
  if (!plainText(value.description)) problems['description'] = 'Informe uma breve descrição para a triagem.';
  if (!value.started_at) problems['started_at'] = 'Informe a data de início.';
  if (!value.ended_at) problems['ended_at'] = 'Informe a data de término.';
  else if (value.started_at && value.ended_at <= value.started_at) problems['ended_at'] = 'O término deve ser posterior ao início.';
  if (!enrolled) {
    if (value.birth_mode === 'year' && !/^\d{4}$/.test(String(value.birth_year))) problems['birth_year'] = 'Informe o ano de nascimento (4 dígitos).';
    if (value.birth_mode === 'range' && !value.first_birth_month) problems['first_birth_month'] = 'Informe o mês inicial do intervalo.';
    if (value.birth_mode === 'range' && value.first_birth_month && value.second_birth_month && value.second_birth_month <= value.first_birth_month) problems['second_birth_month'] = 'O fim do intervalo deve ser posterior ao início.';
  }
  if (!value.shift) problems['shift'] = 'Informe o turno.';
  if (!value.unlimited_places && totalPlaces(value) === 0) problems['male_places'] = 'Informe ao menos uma vaga ou marque vagas ilimitadas.';
  if (!value.admission_process_id) problems['admission_process_id'] = 'Escolha o processo de admissão.';
  if (!hasContent(value.signup_text)) problems['signup_text'] = 'Informe o texto da inscrição.';
  if (!hasContent(value.approval_text_male)) problems['approval_text_male'] = 'Informe o texto de aprovação masculino.';
  if (!hasContent(value.approval_text_female)) problems['approval_text_female'] = 'Informe o texto de aprovação feminino.';
  if (!only) return problems;
  return Object.fromEntries(Object.entries(problems).filter(([key]) => (FIELD_TAB[key] ?? 'basics') === only));
}

/** Valores do formulário → corpo da API; `editing` quando o processo já existe. */
export function processBody(value: Values, editing: boolean, enrolled: boolean): Record<string, unknown> {
  const body: Record<string, unknown> = {
    name: value.name.trim(), description: value.description || null, started_at: value.started_at, ended_at: value.ended_at, length: value.length.trim() || null,
    shift: value.shift, allowed_region_ids: value.allowed_region_ids, unlimited_places: value.unlimited_places,
    male_places: value.unlimited_places ? 0 : value.male_places, female_places: value.unlimited_places ? 0 : value.female_places, lgbt_places: value.unlimited_places ? 0 : value.lgbt_places,
    private: value.private, signup_text: value.signup_text || null, approval_text_male: value.approval_text_male || null,
    approval_text_female: value.approval_text_female || null, approval_text_lgbt: value.approval_text_lgbt || null,
  };
  if (editing) body['activated'] = value.activated;
  if (!enrolled) {
    Object.assign(body, value.birth_mode === 'year'
      ? { birth_year: Number(value.birth_year), first_birth_month: null, second_birth_month: null }
      : { birth_year: null, first_birth_month: value.first_birth_month, second_birth_month: value.second_birth_month || null });
  }
  if (!editing || (value.replace_admission && !enrolled)) body['admission_process_id'] = value.admission_process_id;
  return body;
}

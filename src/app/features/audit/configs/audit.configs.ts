import { Filters } from '../models/audit-page.models';

export const AUDIT_ACTIONS: Record<string, { label: string; tone: 'g' | 'b' | 'r' | 'a' | 'n' }> = {
  CREATE: { label: 'Criação', tone: 'g' }, UPDATE: { label: 'Edição', tone: 'b' }, DELETE: { label: 'Exclusão', tone: 'r' }, RESTORE: { label: 'Restauração', tone: 'a' },
  ADD_STEP: { label: 'Inclusão na etapa', tone: 'n' }, APPROVE: { label: 'Aprovação', tone: 'g' }, APPROVE_STEP: { label: 'Aprovação na etapa', tone: 'g' },
  DISAPPROVE_STEP: { label: 'Reprovação na etapa', tone: 'r' }, PREVIOUS_STEP: { label: 'Volta de etapa', tone: 'a' }, CREATE_APPRENTICE: { label: 'Criação de aprendiz', tone: 'g' },
};
export const AUDIT_ORIGINS: Record<string, string> = { screen: 'Tela', import: 'Importação', job: 'Rotina automática', api: 'API' };
export const AUDIT_STATES: Record<string, string> = { missing: 'não informado', null: 'nulo', empty: 'vazio', unavailable: 'indisponível' };
export const EMPTY_AUDIT_FILTERS: Filters = { from_day: '', from_time: '', to_day: '', to_time: '', user: '', module: '', record: '', action: '', field: '', origin: '', q: '', table: '' };
/** Filtros que vão para a URL e para a API com o mesmo nome. */
export const PLAIN_AUDIT_FILTERS = ['user', 'module', 'record', 'action', 'field', 'origin', 'q', 'table'] as const;
export const AUDIT_PER_PAGE = [20, 50, 100, 200].map(id => ({ id, text: `${id} por página` }));

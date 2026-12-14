import { CrudOption } from '@shared/crud/models/crud.models';
import { ContractFilters } from '../models/contracts-page.models';

export { CONTRACT_STATUS, DEPARTMENTS } from '@shared/configs/contracts.configs';

/** Onde os filtros ficam guardados na sessão do navegador. */
export const CONTRACT_FILTERS_KEY = 'asam.contracts.central.filters';
export const EMPTY_CONTRACT_FILTERS: ContractFilters = { classMode: 'all', class: null, periodField: 'both', periodFrom: '', periodTo: '', status: null, payroll: null };
export const CLASS_MODES: CrudOption[] = [{ id: 'all', text: 'Todas as turmas' }, { id: 'current', text: 'Turma atual (Em Andamento)' }];
export const PERIOD_FIELDS: CrudOption[] = [{ id: 'both', text: 'Início ou término' }, { id: 'start', text: 'Início' }, { id: 'end', text: 'Término' }];
export const PAYROLL_OPTIONS: CrudOption[] = [{ id: 'true', text: 'Sim' }, { id: 'false', text: 'Não' }];
export const CONTRACT_IMPORT_HINT = 'Use somente XLSX ou CSV UTF-8 com separador ponto e vírgula. Cabeçalho: CPF, UUID Empresa, CNPJ Empresa, Departamento, Data Inicial e Data Final. '
  + 'Para novos contratos, CPF, UUID ou CNPJ e Data Inicial são obrigatórios; departamento e Data Final são opcionais. Em contratos existentes, campos vazios preservam os dados atuais. '
  + 'Datas: DD/MM/AAAA ou AAAA-MM-DD. Limite: 500 linhas.';

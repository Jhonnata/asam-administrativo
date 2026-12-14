import { COMMENT_COLUMN } from '@shared/grid/services/grid-comments';
import { IGridColumn } from '@shared/components/grid-table';

/** Filtros da lista guardados no navegador, como o legado fazia (turma, situação e matrícula). */
export const APPRENTICE_FILTERS_KEY = 'admin-apprentices-filters';
export const APPRENTICE_STATUS_OPTIONS = [{ id: 'all', text: 'Todos' }, { id: '1', text: 'Ativos' }, { id: '0', text: 'Inativos' }];

export const APPRENTICE_COLUMNS: IGridColumn[] = [
  COMMENT_COLUMN,
  { columnDef: 'ra', field: 'ra', text: 'Matrícula', type: 'text', editable: true, options: { inline: true }, width: '125px', sticky: true },
  { columnDef: 'apprentice', field: 'name', text: 'Aprendiz', type: 'text', sort: true, sticky: true, minWidth: 360 },
  { columnDef: 'email', field: 'email', text: 'E-mail', type: 'text', editable: true, options: { inline: true }, minWidth: 200 },
  { columnDef: 'birthdate', field: 'birthdate', text: 'Data de nascimento', type: 'date', editable: true, sort: true, options: { storageFormat: 'YYYY-MM-DD', displayFormat: 'DD/MM/YYYY' }, width: '155px', align: 'center' },
  { columnDef: 'classes', field: 'classes', text: 'Turmas', type: 'text', width: '170px', align: 'center' },
  { columnDef: 'activated', field: 'activated', text: 'Ativo', type: 'switcher', editable: true, width: '85px', align: 'center' },
  { columnDef: 'actions', field: 'id', text: 'Ações', type: 'text', width: '200px', align: 'center' },
];

export const CADASTRAL_COLUMNS: IGridColumn[] = [
  { columnDef: 'id', field: 'id', text: 'ID', type: 'text', width: '80px', align: 'center' },
  { columnDef: 'name', field: 'name', text: 'Aprendiz', type: 'text', minWidth: 300, sticky: true },
  { columnDef: 'cpf', field: 'cpf', text: 'CPF', type: 'text', width: '170px' },
  { columnDef: 'status', field: 'cadastralOpen', text: 'Edição', type: 'text', width: '130px', align: 'center' },
  { columnDef: 'actions', field: 'id', text: 'Ações', type: 'text', width: '210px', align: 'center' },
];

export const CADASTRAL_STATUS: Record<string, { label: string; tone: string }> = {
  PENDING: { label: 'Pendente', tone: 'a' }, APPROVED: { label: 'Gravada', tone: 'g' }, REJECTED: { label: 'Rejeitada', tone: 'r' }, REOPENED: { label: 'Reaberta', tone: 'b' },
};

export const COURSE_STATUS: Record<string, [string, 'g' | 'b' | 'o' | 'r' | 'n']> = {
  not_started: ['Não iniciado', 'n'], in_progress: ['Em andamento', 'b'], started: ['Em andamento', 'b'], paused: ['Pausado', 'o'], completed: ['Concluído', 'g'], reset: ['Reiniciado', 'r'],
};

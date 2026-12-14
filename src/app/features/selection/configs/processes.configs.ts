import { COMMENT_COLUMN } from '@shared/grid/services/grid-comments';
import { IGridColumn } from '@shared/components/grid-table';

export const PROCESS_STATUS: Record<string, { label: string; tone: string; hint: string }> = {
  opened: { label: 'Aberto', tone: 'b', hint: 'Recebendo inscrições' },
  inProgress: { label: 'Em andamento', tone: 'g', hint: 'Etapas em execução' },
  finished: { label: 'Finalizado', tone: 'n', hint: 'Processo encerrado' },
};

export const PROCESS_COLUMNS: IGridColumn[] = [
  COMMENT_COLUMN,
  { columnDef: 'process', field: 'name', text: 'Processo de triagem', type: 'text', sort: true, sticky: true, minWidth: 320 },
  { columnDef: 'period', field: 'startedAt', text: 'Período', type: 'text', sort: true, width: '210px', maxWidth: 240 },
  { columnDef: 'situation', field: 'endedAt', text: 'Situação', type: 'text', width: '140px', maxWidth: 160, align: 'center' },
  { columnDef: 'active', field: 'activated', text: 'Ativo', type: 'text', width: '125px', maxWidth: 135, align: 'center' },
  { columnDef: 'actions', field: 'id', text: 'Ações', type: 'text', width: '170px', maxWidth: 190, align: 'center' },
];

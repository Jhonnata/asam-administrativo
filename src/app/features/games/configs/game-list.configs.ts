import { IGridColumn } from '@shared/components/grid-table';
import { actionsColumn, activeColumn, column } from '@shared/records/records.utils';

export const GAME_LIST_TABLE_KEY = 'admin-games-v1';

export const GAME_STYLES = [{ id: 'quiz', text: 'Quiz' }, { id: 'canvas', text: 'Canvas' }, { id: 'hybrid', text: 'Híbrido' }];
export const GAME_VIEWS = [{ id: 'default', text: 'Padrão' }, { id: 'map', text: 'Mapa' }, { id: 'quiz', text: 'Quiz' }, { id: 'canvas', text: 'Canvas' }];

export function gameListColumns(editable: boolean): IGridColumn[] {
  return [
    column('name', 'Jogo', { sort: true, minWidth: 300 }),
    column('style', 'Estilo', { width: '120px' }),
    column('score', 'Pontos', { width: '100px', align: 'center' }),
    column('published', 'Situação', { width: '130px', align: 'center' }),
    column('created_at', 'Criado em', { sort: true, width: '130px' }),
    activeColumn(editable),
    actionsColumn(3),
  ];
}

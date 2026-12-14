import { IGridColumn } from '@shared/components/grid-table';
import { actionsColumn, activeColumn, column } from '@shared/records/records.utils';

export const SITE_SLIDER_TABLE_KEY = 'admin-site-sliders-v1';

export const SLIDER_TEMPLATES = [{ id: 'full-image', text: 'Imagem inteira' }, { id: 'left-layer', text: 'Camada à esquerda' }, { id: 'right-layer', text: 'Camada à direita' }, { id: 'center-text', text: 'Texto centralizado' }];
export const LAYER_POSITIONS = [{ id: 'left', text: 'Esquerda' }, { id: 'right', text: 'Direita' }];

export function siteSliderColumns(editable: boolean): IGridColumn[] {
  return [
    column('order', 'Ordem', { width: '90px', align: 'center' }),
    column('name', 'Nome', { minWidth: 240 }),
    column('title', 'Título', { minWidth: 240 }),
    column('template', 'Modelo', { width: '170px' }),
    activeColumn(editable),
    actionsColumn(2),
  ];
}

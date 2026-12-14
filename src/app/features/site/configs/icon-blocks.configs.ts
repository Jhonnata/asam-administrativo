import { IGridColumn } from '@shared/components/grid-table';
import { IconBlockValue } from '../models/site.models';

export const ICON_BLOCK_TABLE_KEY = 'admin-site-icon-blocks-v1';

export const EMPTY_BLOCK: IconBlockValue = { title: '', caption: '', color: '', icon: '', btn: '', btnLink: '', activated: true };

export const ICON_BLOCK_COLUMNS = [
  { columnDef: 'order', field: 'order', text: 'Ordem', type: 'number', width: '90px', align: 'center' },
  { columnDef: 'icon', field: 'icon', text: 'Ícone', type: 'text', width: '90px', align: 'center' },
  { columnDef: 'title', field: 'title', text: 'Título', type: 'text', minWidth: 260 },
  { columnDef: 'caption', field: 'caption', text: 'Texto', type: 'text', minWidth: 320 },
  { columnDef: 'activated', field: 'activated', text: 'Situação', type: 'switcher', editable: true, width: '110px', align: 'center' },
  { columnDef: 'actions', field: 'id', text: 'Ações', type: 'text', width: '110px', resizable: false },
] as IGridColumn[];

const tones = ['Azul Claro', 'Azul Médio', 'Azul Escuro', 'Vermelho Claro', 'Vermelho Médio', 'Vermelho Escuro', 'Verde Claro', 'Verde Médio', 'Verde Escuro', 'Laranja Claro', 'Laranja Médio', 'Laranja Escuro', 'Roxo Claro', 'Roxo Médio', 'Roxo Escuro'];

/** As classes de cor do site, com os mesmos nomes do admin antigo. */
export const BLOCK_COLORS: { id: string; text: string }[] = [
  ...[1, 2, 3].map(n => ({ id: `g-bg-cor_0${n} g-color-white`, text: `Background 0${n}` })),
  ...tones.map((tone, index) => {
    const n = String(index + 4).padStart(2, '0');
    return { id: `g-bg-cor_${n} g-color-white`, text: `Background ${n} - ${tone}` };
  }),
  { id: 'g-bg-cyan-opacity-0_9--after g-color-white', text: 'Background Ciano' },
  { id: 'g-bg-purple-opacity-0_9--after  g-color-white', text: 'Background Púrpura' },
  { id: 'g-bg-teal-opacity-0_9--after  g-color-white', text: 'Background Verde' },
];

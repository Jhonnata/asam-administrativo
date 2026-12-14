import { IGridColumn } from '@shared/components/grid-table';
import { AbsenceFilters } from '../models/absences.models';

export const ABSENCE_TABLE_KEY = 'admin-absences-page-v1';

export const EMPTY_ABSENCE_FILTERS: AbsenceFilters = { apprentice: null, classId: null, partnerId: null, tag: null };

/** As 12 etiquetas do legado: o valor gravado é a classe antiga do Bootstrap/Nifty. */
export const ABSENCE_TAGS: { id: string; color: string; label: string }[] = [
  { id: 'bg-gray-light', color: '#f8f9fa', label: 'Cinza claro' },
  { id: 'bg-gray', color: '#e9eeef', label: 'Cinza' },
  { id: 'bg-gray-dark', color: '#cbd7da', label: 'Cinza escuro' },
  { id: 'bg-info', color: '#03a9f4', label: 'Azul claro' },
  { id: 'bg-primary', color: '#25476a', label: 'Azul escuro' },
  { id: 'bg-success', color: '#8bc34a', label: 'Verde' },
  { id: 'bg-mint', color: '#26a69a', label: 'Menta' },
  { id: 'bg-pink', color: '#f06292', label: 'Rosa' },
  { id: 'bg-danger', color: '#f44336', label: 'Vermelho' },
  { id: 'bg-purple', color: '#ab47bc', label: 'Roxo' },
  { id: 'bg-warning', color: '#ffb300', label: 'Amarelo' },
  { id: 'bg-dark', color: '#3a444e', label: 'Grafite' },
];

export const tagColor = (tag: string | null): string | null => ABSENCE_TAGS.find(item => item.id === tag)?.color ?? null;

/** Situações do contrato como o legado escrevia. */
export const CONTRACT_STATUS_NAMES: Record<string, string> = {
  EA: 'Em Andamento', A: 'Aguardando', DI: 'Dispensa (Insatisfação)', DC: 'Dispensa (Cadeira)', E: 'Efetivação',
  PI: 'Pedido (Insatisfação)', PIC: 'Pedido (Insatisfação - Cadeira)', TC: 'Término de Contrato',
};

/** Colunas do legado; a de empresa some nas turmas sem contrato. */
export function absenceColumns(withPartner: boolean): IGridColumn[] {
  return [
    { columnDef: 'tag', field: 'tag', text: '', type: 'text', width: '56px', align: 'center', resizable: false },
    { columnDef: 'apprentice', field: 'apprentice', text: 'Aprendiz', type: 'text', minWidth: 215 },
    ...(withPartner ? [{ columnDef: 'partner', field: 'partner', text: 'Empresa', type: 'text', minWidth: 180 }] : []),
    { columnDef: 'class', field: 'class_name', text: 'Turma - Atividade Socioeducativa', type: 'text', minWidth: 210 },
    { columnDef: 'absence', field: 'present', text: 'Falta', type: 'text', width: '150px' },
    { columnDef: 'justified', field: 'justified', text: 'Justificativa', type: 'text', minWidth: 180 },
    { columnDef: 'note', field: 'note', text: 'Obs.:', type: 'text', minWidth: 140 },
  ] as IGridColumn[];
}

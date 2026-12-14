import { IGridColumn } from '@shared/components/grid-table';
import { StatusFilter, statusParams } from '@shared/components/status-filter/status-filter.component';
import { ConfirmService } from '@shared/services/confirm.service';
import { ExportCell, ExportTable } from '@shared/utils/table-export';

/** Coluna de texto do grid; `extra` troca o que for preciso (largura, ordenação, edição). */
export function column(key: string, text: string, extra: Partial<IGridColumn> = {}): IGridColumn {
  return { columnDef: key, field: key, text, type: 'text', sort: false, ...extra };
}

/** Edição direta na célula (como o x-editable do legado). */
export const inlineText = { editable: true, options: { inline: true } } as Partial<IGridColumn>;
export const inlineArea = { type: 'textbox', editable: true } as Partial<IGridColumn>;
export const inlineSelect = (list: { id: string | number; text: string }[]) => ({ type: 'select', editable: true, list, options: { valueField: 'id', labelField: 'text' } }) as Partial<IGridColumn>;

/** "Ativo" com chave na própria tabela; sem permissão (ou nos excluídos) vira o selo "Situação". */
export function activeColumn(editable: boolean): IGridColumn {
  return editable
    ? column('activated', 'Ativo', { type: 'switcher', editable: true, width: '110px', align: 'center' })
    : { ...column('state', 'Situação', { width: '120px', align: 'center' }), field: 'activated' };
}

export function actionsColumn(buttons: number): IGridColumn {
  return { ...column('actions', 'Ações', { width: `${Math.max(90, 40 + buttons * 34)}px`, resizable: false }), field: 'id' };
}

/** Parâmetros de situação da listagem (o site usa `activated` no lugar de `active`). */
export function statusQuery(status: StatusFilter, activeParam = 'active'): Record<string, string> {
  const params = statusParams(status);
  if (activeParam !== 'active' && 'active' in params) {
    const { active, ...rest } = params;
    return { ...rest, [activeParam]: active };
  }
  return params;
}

export function stateText(row: { deleted_at?: string | null; activated?: boolean }): string {
  return row.deleted_at ? 'Excluído' : row.activated ? 'Ativo' : 'Inativo';
}

/** Planilha/PDF com as colunas pedidas e, no fim, a situação. */
export function exportTable<T extends { deleted_at?: string | null; activated?: boolean }>(name: string, columns: [string, (row: T) => ExportCell][], rows: T[], withState = true): ExportTable {
  return {
    name, title: name,
    headers: [...columns.map(([label]) => label), ...(withState ? ['Situação'] : [])],
    rows: rows.map(row => [...columns.map(([, value]) => value(row)), ...(withState ? [stateText(row)] : [])]),
  };
}

/** Confirmação de exclusão com o texto padrão dos cadastros. */
export function confirmRemove(confirm: ConfirmService, options: { singular: string; feminine?: boolean; name: string; note?: string; permanent?: boolean }): Promise<boolean> {
  const after = options.permanent ? ' Esta ação não pode ser desfeita.' : ` ${options.feminine ? 'Ela poderá ser restaurada' : 'Ele poderá ser restaurado'} depois.`;
  return confirm.ask({
    title: `Excluir ${options.singular}`,
    message: `Excluir "${options.name}"?${after}${options.note ? ' ' + options.note : ''}`,
    confirmLabel: 'Excluir', danger: true,
  });
}

/** Texto de um HTML do editor (sem marcações nem entidades). */
export function plainText(value: unknown): string {
  if (value === null || value === undefined) return '';
  const doc = new DOMParser().parseFromString(String(value), 'text/html');
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
}

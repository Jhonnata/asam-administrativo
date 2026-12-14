import { IGridColumn } from '@shared/components/grid-table';
import { ReportEditorState } from '../models/reports.models';

export const REPORT_TABLE_KEY = 'admin-reports-page-v1';

export const EMPTY_EDITOR: ReportEditorState = { loading: false, value: { name: '', description: '', profiles: [], definition: '' }, saving: false, error: null, problems: [], checked: false };

/** Colunas do cadastro do legado: Relatório, Permissão, Status e Ações. */
export function reportColumns(editable: boolean): IGridColumn[] {
  return [
    { columnDef: 'name', field: 'name', text: 'Relatório', type: 'text', minWidth: 300 },
    { columnDef: 'profiles', field: 'profiles', text: 'Permissão', type: 'text', minWidth: 220 },
    editable
      ? { columnDef: 'activated', field: 'activated', text: 'Status', type: 'switcher', editable: true, width: '110px', align: 'center' }
      : { columnDef: 'state', field: 'activated', text: 'Status', type: 'text', width: '110px', align: 'center' },
    { columnDef: 'actions', field: 'id', text: 'Ações', type: 'text', width: '180px', resizable: false },
  ] as IGridColumn[];
}

import { IGridColumn } from '../../../shared/components/grid-table';
import { LookupConfig, LookupFormState } from '../models/lookup.models';

/** Coluna da tabela → campo de ordenação na API. */
export const LOOKUP_SORT_FIELDS: Record<string, string> = { name: 'name', created: 'created_at', code: 'uuid' };

export const EMPTY_LOOKUP_FORM: LookupFormState = { saving: false, error: null, errors: {} };

/** Nome e situação se editam direto na tabela; perfis e modalidades têm código e descrição. */
export function lookupColumns(config: LookupConfig, editable: boolean): IGridColumn[] {
  const columns: IGridColumn[] = [
    { columnDef: 'name', field: 'name', text: 'Nome', type: 'text', sort: true, editable, options: { inline: true }, minWidth: 260 },
  ];
  if (config.profile) {
    columns.unshift({ columnDef: 'code', field: 'uuid', text: 'Código', type: 'text', sort: true, width: '100px' });
    columns.push(
      { columnDef: 'description', field: 'description', text: 'Descrição', type: 'text', editable, options: { inline: true }, minWidth: 260 },
      { columnDef: 'users', field: 'users_count', text: 'Usuários', type: 'text', width: '100px', align: 'center' },
    );
  }
  if (config.modality) {
    columns.push(
      { columnDef: 'uuid', field: 'uuid', text: 'Código', type: 'text', width: '110px', editable, options: { inline: true } },
      { columnDef: 'description', field: 'description', text: 'Descrição', type: 'text', editable, options: { inline: true }, minWidth: 220 },
    );
  }
  columns.push(
    editable
      ? { columnDef: 'activated', field: 'activated', text: 'Ativo', type: 'switcher', editable: true, width: '110px', align: 'center' }
      : { columnDef: 'state', field: 'activated', text: 'Situação', type: 'text', width: '120px', align: 'center' },
    { columnDef: 'created', field: 'created_at', text: 'Criado em', type: 'text', sort: true, width: '130px' },
    { columnDef: 'actions', field: 'id', text: 'Ações', type: 'text', width: '110px', resizable: false },
  );
  return columns;
}

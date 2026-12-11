import { shortDate } from '../../core/format';
import { downloadXlsx, printPdf } from '../../shared/utils/table-export';
import { ExportFormat, LookupConfig, LookupRecord } from './models/lookup.models';

/** Excel ou PDF de um cadastro auxiliar, com as mesmas colunas da tela. */
export function exportLookups(format: ExportFormat, config: LookupConfig, records: LookupRecord[]): void {
  const coded = config.profile || config.modality;
  const state = (record: LookupRecord) => record.deleted_at ? 'Excluído' : record.activated ? 'Ativo' : 'Inativo';
  const table = {
    name: config.resource, title: config.plural,
    headers: [...(coded ? ['Código'] : []), 'Nome', ...(coded ? ['Descrição'] : []), ...(config.profile ? ['Usuários'] : []), 'Situação', 'Criado em'],
    rows: records.map(record => [
      ...(coded ? [record.uuid] : []), record.name, ...(coded ? [record.description] : []), ...(config.profile ? [record.users_count ?? 0] : []),
      state(record), shortDate(record.created_at),
    ]),
  };
  if (format === 'xlsx') downloadXlsx(table); else printPdf(table);
}

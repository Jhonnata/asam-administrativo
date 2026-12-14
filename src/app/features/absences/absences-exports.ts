import { shortDate } from '@core/utils/format';
import { downloadXlsx, ExportTable, printPdf } from '@shared/utils/table-export';
import { CONTRACT_STATUS_NAMES } from './configs/absences.configs';
import { AbsenceRow } from './models/absences.models';

export function exportAbsences(format: 'xlsx' | 'pdf', rows: AbsenceRow[]): void {
  const table: ExportTable = {
    name: 'controle-de-faltas',
    title: 'Controle de Faltas',
    headers: ['Aprendiz', 'CPF', 'E-mail', 'Empresa', 'Contrato', 'Turma', 'Atividade Socioeducativa', 'Data', 'Falta', 'Justificativa', 'Período', 'Obs.'],
    rows: rows.map(row => [
      row.apprentice.name, row.apprentice.cpf, row.apprentice.email, row.partner,
      row.contract ? `${shortDate(row.contract.started_at)} até ${shortDate(row.contract.ended_at)} (${CONTRACT_STATUS_NAMES[row.contract.status ?? ''] ?? 'Sem status'})` : '',
      row.class_name, row.subject_name, shortDate(row.date), row.present ? 'Presente' : 'Ausente',
      row.justified ?? '(Sem justificativa!)',
      row.justified_from || row.justified_to ? `${shortDate(row.justified_from)} até ${shortDate(row.justified_to)}` : '',
      row.note,
    ]),
  };
  if (format === 'xlsx') downloadXlsx(table);
  else printPdf(table);
}

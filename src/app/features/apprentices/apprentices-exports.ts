import { shortDate } from '@core/utils/format';
import { downloadXlsx, printPdf } from '@shared/utils/table-export';
import { formatCpf } from '@shared/utils/person-format';
import { ApprenticeRow } from './models/apprentice.models';

/** Excel/PDF com os aprendizes do filtro (o showExport do legado). */
export function exportApprentices(format: 'xlsx' | 'pdf', rows: ApprenticeRow[]): void {
  const table = {
    name: 'aprendizes', title: 'Aprendizes',
    headers: ['Mat.', 'CPF', 'Turma(s)', 'Aprendiz', 'E-mail', 'Dt. Nasc.', 'Ativo'],
    rows: rows.map(row => [row.ra ?? '', formatCpf(row.cpf), (row.classes ?? []).map(item => item.name).filter(Boolean).join(', '), row.socialName || row.name, row.email ?? '', shortDate(row.birthdate), row.activated ? 'Sim' : 'Não']),
  };
  if (format === 'xlsx') downloadXlsx(table); else printPdf(table);
}

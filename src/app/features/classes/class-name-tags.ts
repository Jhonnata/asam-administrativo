import { save } from '../../shared/utils/table-export';
import { PdfLine, textPdf } from '../../shared/utils/text-pdf';
import { shortName } from './class.utils';

/** "Gerar Crachás" (`createNameTags`): um crachá por página com o nome (primeiro e último), o CPF e a turma. */
export function exportNameTags(rows: Record<string, any>[], className: string, fileName: string): void {
  const pages: PdfLine[][] = rows.map(row => [
    { text: shortName(row['apprentice']?.name), size: 30, bold: true, gap: 160 },
    { text: String(row['apprentice']?.name ?? ''), size: 13, gap: 12 },
    { text: `CPF: ${row['apprentice']?.cpf ?? '***.***.***-**'}`, size: 12, gap: 8 },
    { text: className, size: 12, color: '#25476a', gap: 8 },
  ]);
  save(new Blob([textPdf(pages)], { type: 'application/pdf' }), fileName);
}

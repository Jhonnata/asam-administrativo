import { shortDate } from '../../core/format';
import { downloadXlsx, escapeHtml, ExportCell, printHtml, printPdf } from '../../shared/utils/table-export';
import { SubscriberPersonality } from './models/subscriber-profile.models';
import { personalityBars, personalityTexts } from './selection.utils';
import { GENDER_LABEL } from './configs/subscribers.configs';
import { Subscriber } from './models/subscriber-profile.models';

export function exportSubscribers(format: 'xlsx' | 'pdf', name: string, title: string, rows: Subscriber[], situation: (row: Subscriber) => string): void {
  const table = {
    name,
    title,
    headers: ['Candidato', 'E-mail', 'CPF', 'Celular', 'Sexo', 'Nascimento', 'Nº inscrição', 'Inscrito em', 'Etapa atual', 'Situação'],
    rows: rows.map((row): ExportCell[] => [
      row.applicant.social_name || row.applicant.name, row.applicant.email, row.applicant.cpf, row.applicant.cell_phone, row.gender ? GENDER_LABEL[row.gender] ?? row.gender : '—',
      row.birthdate ? shortDate(row.birthdate) : '', row.number, row.enrolled_at ? shortDate(row.enrolled_at, true) : '', row.current_step_name, situation(row),
    ]),
  };
  if (format === 'xlsx') downloadXlsx(table); else printPdf(table);
}

/** Resultado de um teste de personalidade em PDF: barras e explicação de cada perfil. */
export function printPersonality(candidate: string, test: SubscriberPersonality): void {
  const bars = personalityBars(test).map(bar => `<div class="bar"><span>${escapeHtml(bar.label)}</span><i><b style="width:${Math.max(0, Math.min(100, bar.percent))}%"></b></i><strong>${escapeHtml(bar.text)}</strong></div>`).join('');
  const texts = personalityTexts(test).map(item => `<h2>${escapeHtml(item.heading)}</h2><p class="text">${escapeHtml(item.description)}</p>`).join('');
  printHtml(`${test.name} - ${candidate}`, `
    @page { size: A4; margin: 15mm; }
    body { font: 11px/1.45 Figtree, Arial, sans-serif; color: #1f2937; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    h1 { font-size: 17px; margin: 0; } h2 { font-size: 12px; margin: 12px 0 2px; color: #1f344b; }
    .sub { margin: 2px 0 14px; color: #6b7280; } .text { margin: 0; white-space: pre-line; }
    .bar { display: grid; grid-template-columns: 170px 1fr 60px; gap: 8px; align-items: center; margin-bottom: 5px; }
    .bar i { height: 8px; border-radius: 8px; background: #e5e7eb; overflow: hidden; } .bar b { display: block; height: 100%; background: #1f344b; }
    .bar strong { text-align: right; }
  `, `<h1>${escapeHtml(candidate)}</h1><p class="sub">Teste: ${escapeHtml(test.name)} (${escapeHtml(test.type)})</p>${bars}${texts}`);
}

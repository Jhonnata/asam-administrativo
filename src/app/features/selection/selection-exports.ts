import { shortDate } from '@core/utils/format';
import { downloadXlsx, escapeHtml, ExportCell, printHtml, printPdf } from '@shared/utils/table-export';
import { SubscriberPersonality } from './models/subscriber-profile.models';
import { Axis, FactorScore, PersonalityReport } from './models/personality-report.models';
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

/** O relatório detalhado de Big Five ou MBTI em A4, para anexar à entrevista. */
export function printPersonalityReport(report: PersonalityReport): void {
  const list = (title: string, items: string[]) => items.length ? `<h2>${title}</h2><ul>${items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : '';
  const bar = (label: string, percent: number, text: string) => `<div class="bar"><span>${escapeHtml(label)}</span><i><b style="width:${Math.max(0, Math.min(100, percent))}%"></b></i><strong>${escapeHtml(text)}</strong></div>`;
  const scores = report.test.type === 'MBTI'
    ? (report.dimensions as Axis[]).map(axis => {
      const pole = axis.poles.find(item => item.letter === axis.preferred) ?? axis.poles[0];
      return bar(`${pole.name} (${pole.letter})`, pole.percent, `${Math.round(pole.percent)}%`) + `<p class="note">${escapeHtml(pole.text)}</p>`;
    }).join('')
    : (report.dimensions as FactorScore[]).map(factor => bar(factor.name, factor.score * 20, factor.score.toFixed(1).replace('.', ',')) + `<p class="note">${escapeHtml(factor.meaning)}</p>`).join('');
  const reading = report.interpretation;
  const title = `${report.code ? `${report.code} · ` : ''}${reading.title}`;

  printHtml(`${report.test.name} - ${report.candidate.name}`, `
    @page { size: A4; margin: 15mm; }
    body { font: 11px/1.45 Figtree, Arial, sans-serif; color: #1f2937; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    h1 { font-size: 17px; margin: 0; } h2 { font-size: 12px; margin: 14px 0 4px; color: #1f344b; }
    .sub { margin: 2px 0 10px; color: #6b7280; } ul { margin: 0; padding-left: 16px; }
    .bar { display: grid; grid-template-columns: 190px 1fr 40px; gap: 8px; align-items: center; margin-top: 8px; }
    .bar i { height: 8px; border-radius: 8px; background: #e5e7eb; overflow: hidden; } .bar b { display: block; height: 100%; background: #1f344b; }
    .bar strong { text-align: right; } .note { margin: 2px 0 0; color: #4b5563; } footer { margin-top: 18px; color: #6b7280; font-size: 10px; }
  `, `<h1>${escapeHtml(report.candidate.name)}</h1><p class="sub">${escapeHtml(report.test.name)} · inscrição ${escapeHtml(report.candidate.number)}</p>
    ${report.outdated ? '<p><strong>Atenção: resultado de uma versão antiga do teste, em que algumas perguntas contavam para o lado errado.</strong></p>' : ''}
    <h2>${escapeHtml(title)}</h2><p>${escapeHtml(reading.summary)}</p>${scores}
    ${list('Pontos fortes', reading.strengths)}${list('Pontos de atenção', reading.attention)}${list('Perguntas para a entrevista', reading.interview_questions)}
    <footer>O resultado mostra preferências declaradas pelo próprio candidato. Serve para conduzir a conversa e não deve, sozinho, aprovar ou reprovar ninguém.</footer>`);
}

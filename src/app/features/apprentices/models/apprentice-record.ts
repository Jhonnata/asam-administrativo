import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../../core/api-url';
import { camelKeys } from '../../../core/case';

type Row = Record<string, unknown>;

/** Motivos de saída mostrados no Aprendizado prático (os mesmos do legado). */
const EXIT_REASONS: Record<string, string> = {
  DI: 'Dispensa (Insatisfação)', DC: 'Dispensa (Cadeira)', PI: 'Pedido (Insatisfação)', PIC: 'Pedido (Insatisfação - Cadeira)', TC: 'Término de Contrato',
};
const RETURNS: Record<string, string> = { RP: 'Positivo', RN: 'Negativo' };
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const esc = (value: unknown): string => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));
const stripTags = (value: unknown): string => String(value ?? '').replace(/<[^>]+>/g, '');
const upper = (value: unknown, fallback = '----------'): string => (value ? String(value).toUpperCase() : fallback);
const or = (value: unknown, fallback: string): string => (value === null || value === undefined || value === '' ? fallback : String(value));
function day(value: unknown): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ''));
  return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
}
function dateTime(value: unknown): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(String(value ?? ''));
  return match ? `${match[3]}/${match[2]}/${match[1]} ${match[4]}:${match[5]}` : day(value);
}
function listText(value: unknown, fallback = ' ------- '): string {
  const items = Array.isArray(value) ? value : String(value ?? '').split(';');
  return items.map(item => String(item ?? '').trim()).filter(Boolean).join(', ') || fallback;
}
/** Sim/Não dos campos-marcador: o legado mostrava o texto gravado ou o traço. */
function flag(value: unknown): string {
  if (value === true || value === 1 || value === '1') return 'SIM';
  if (value === false || value === 0 || value === '0') return 'NÃO';
  return or(value, '-----------');
}
function fill(rows: string[][], size: number, columns: number): string[][] {
  const filled = [...rows];
  while (filled.length < size) filled.push(Array(columns).fill(' '));
  return filled;
}

function table(title: string, headers: string[], rows: string[][], widths: string[]): string {
  return `<h2>${esc(title)}</h2><table class="list"><colgroup>${widths.map(width => `<col style="width:${width}">`).join('')}</colgroup>`
    + `<thead><tr>${headers.map(header => `<th>${esc(header)}</th>`).join('')}</tr></thead>`
    + `<tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${esc(cell) || '&nbsp;'}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

/**
 * Ficha completa do aprendiz (downloadStudentRecord do legado): dados cadastrais, filiação e turma, contatos para recado,
 * escolas, entrevistas marcadas para a ficha e aprendizado prático, sobre o fundo "Ficha Individual do Aprendiz".
 * Abre uma janela de impressão (salvar em PDF pelo navegador), como a ficha do legado abria o PDF.
 */
export async function printApprenticeRecord(http: HttpClient, id: number | string): Promise<void> {
  // a janela abre antes das consultas para o navegador não barrar o pop-up
  const popup = window.open('', '_blank');
  if (!popup) throw new Error('O navegador bloqueou a janela da ficha. Libere os pop-ups deste site.');
  popup.document.write('<title>Ficha Completa do Aprendiz</title><p style="font:13px Arial;padding:24px">Gerando a ficha…</p>');

  try {
    const [overviewBody, interviewsBody] = await Promise.all([
      firstValueFrom(http.get<{ data: Row }>(apiUrl(`apprentices/${id}/overview`))),
      firstValueFrom(http.get<{ data: Row[] }>(apiUrl(`apprentices/${id}/interviews`), { params: { show_in_record: 1 } })).catch(() => ({ data: [] as Row[] })),
    ]);
    const overview = camelKeys<Row>(overviewBody.data);
    const person = (overview['apprentice'] ?? {}) as Row;
    const contracts = (overview['contracts'] ?? []) as Row[];
    const classes = (overview['classes'] ?? []) as Row[];
    const contacts = (overview['contacts'] ?? []) as Row[];
    const schools = (overview['schools'] ?? []) as Row[];
    const interviews = camelKeys<Row[]>(interviewsBody.data ?? []);
    const course = classes[0];
    const period = course
      ? `${day(course['startedAt']) || '__/__/____'} à ${day(course['concludedAt']) || day(course['endedAt']) || '__/__/____'}`
      : '';
    const address = person['address'] ? upper(`${person['address'] ?? ''}, ${person['addressNumber'] ?? ''} ${person['addressComplement'] ?? ''}`) : '----------';
    const district = person['addressDistrict'] ? upper(`${person['addressDistrict']}  - CEP: ${person['zip'] ?? ''} - ${person['addressCity'] ?? ''}/${person['addressState'] ?? ''}`) : '----------';
    const photo = String(person['photoUrl'] ?? person['photoThumbUrl'] ?? '');
    const label = (text: string) => `<th>${esc(text)}</th>`;
    const value = (text: unknown, span = 1, extra = '') => `<td${span > 1 ? ` colspan="${span}"` : ''}${extra ? ` class="${extra}"` : ''}>${esc(text)}</td>`;

    const registry = `<table class="form"><colgroup>${[66, 10, 150, 66, 44, 66, 40, 100].map(width => `<col style="width:${width}pt">`).join('')}</colgroup><tbody>
      <tr>${label('Nome:')}${value(upper(person['name'], ''), 2, 'strong')}${label('Matrícula:')}${value(person['ra'] ?? '', 2, 'strong')}<td colspan="2" rowspan="5"></td></tr>
      <tr>${label('Nome Social:')}${value(upper(person['socialName'], '-----------'), 2)}${label('Dt. Nascimento:')}${value(day(person['birthdate']), 2)}</tr>
      <tr>${label('Cor/Raça:')}${value(upper(person['race'], ''), 2)}${label('LGBTQIAP+:')}${value(flag(person['lgbt']), 2)}</tr>
      <tr>${label('Telefone:')}${value(or(person['phone'], '(--) -----:-----'), 2)}${label('Celular:')}${value(or(person['cellPhone'], '(--) -----:-----'), 2)}</tr>
      <tr>${label('Email:')}${value(person['email'] ?? '', 2)}${label('Escolaridade:')}${value(upper(overview['educationName'], ''), 2)}</tr>
      <tr>${label('Naturalidade:')}${value(upper(person['birthPlace']), 2)}${label('CTPS:')}${value(or(person['ctps'], '----------'), 4)}</tr>
      <tr>${label('RG:')}${value(or(person['rg'], '----------'), 2)}${label('CPF:')}${value(person['cpf'] ?? '', 4)}</tr>
      <tr>${label('Reservista:')}${value(or(person['reservist'], '----------'), 2)}${label('Título Eleitor:')}${value(or(person['voterTitle'], '------------'), 4)}</tr>
      <tr>${label('Doenças Limitadoras:')}${value(or(person['healthProblems'], '-----------'), 2)}${label('Deficiência:')}${value(or(person['disability'], '-----------'), 4)}</tr>
      <tr>${label('Área de Interesse:')}${value(listText(person['interestArea']), 7)}</tr>
      <tr>${label('Área de Estudo:')}${value(listText(person['studyArea']), 7)}</tr>
      <tr><th colspan="2">Disponibilidade para final de semana:</th>${value(listText(person['weekendAvailability']), 6)}</tr>
      <tr>${label('Endereço:')}${value(address, 7)}</tr>
      <tr>${label('Bairro:')}${value(district, 7)}</tr>
      <tr>${label('Pai:')}${value(upper(person['fatherName']), 2)}${label('Telefone:')}${value(or(person['fatherPhone'], '(--) -----:----'), 2)}<th colspan="2" class="course">${esc(course?.['name'] ?? '')}</th></tr>
      <tr>${label('Profissão:')}${value(upper(person['fatherWork']), 2)}${label('Estado Civil:')}${value(upper(person['fatherMaritalStatus']), 2)}<td colspan="2" class="course">${esc(period)}</td></tr>
      <tr>${label('Mãe:')}${value(upper(person['motherName']), 2)}${label('Telefone:')}${value(or(person['motherPhone'], '(--) ----:----'), 4)}</tr>
      <tr>${label('Profissão:')}${value(upper(person['motherWork']), 2)}${label('Estado Civil:')}${value(upper(person['motherMaritalStatus']), 4)}</tr>
    </tbody></table>`;

    const contactRows = fill(contacts.map(contact => [String(contact['name'] ?? ''), String(contact['kinship'] ?? ''), String(contact['cellPhone'] ?? ''), String(contact['phone'] ?? '')]), 3, 4);
    const schoolRows = fill(schools.map(school => [upper(school['name'], ''), String(school['class'] ?? ''), String(school['grade'] ?? ''), day(school['startedAt']), day(school['endedAt']), String(school['phone'] ?? '')]), 2, 6);
    const interviewRows = fill(interviews.map(interview => {
      const status = interview['infoStatus'] ? `Retorno: ${RETURNS[String(interview['infoStatus'])] ?? 'indefinido'}` : '';
      const note = interview['note'] ? `Obs.: ${stripTags(interview['note'])}` : '';
      return [String((interview['partner'] as Row | null)?.['name'] ?? ''), dateTime(interview['attendanceDate']), `${status}  ${note}`.trim()];
    }), 9, 3);
    const contractRows = fill(contracts.map(contract => [String(contract['partner'] ?? ''), day(contract['startedAt']), day(contract['endedAt']), EXIT_REASONS[String(contract['status'] ?? '')] ?? '', stripTags(contract['note'])]), 2, 5);
    const today = new Date();

    const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Ficha Completa do Aprendiz - ${esc(person['name'])}</title><style>
      @page{size:A4;margin:0}
      *{box-sizing:border-box}
      body{margin:0;font:9pt Roboto,Arial,sans-serif;color:#333;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      .page{position:relative;width:210mm;min-height:297mm;padding:20pt 10pt 34pt;background:url('${location.origin}/assets/img/bg_ficha.png') top left/210mm 297mm no-repeat}
      h2{margin:12pt 0 4pt;font-size:9pt;color:#aaaaab;font-weight:700;text-transform:uppercase}
      h2.first{margin-top:62pt}
      table{width:100%;border-collapse:collapse;table-layout:fixed}
      .form th{color:#aaaaab;font-size:7.5pt;line-height:1.15;font-weight:700;text-align:left;padding:3pt 2pt;vertical-align:top}
      .form td{font-size:8pt;padding:3pt 2pt;vertical-align:top;overflow-wrap:anywhere}
      .form td.strong{font-weight:700}
      .photo{position:absolute;left:489pt;top:97pt;width:89pt;height:111pt;object-fit:cover}
      .form .course{color:#aaaaab;font-weight:700;font-size:8pt}
      .list th{font-size:8pt;text-align:left;padding:3pt;border:.4pt solid #ddd;background:#f7f7f9}
      .list td{font-size:7pt;font-weight:600;padding:2pt 3pt;border:.4pt solid #ddd;height:13pt;overflow-wrap:anywhere}
      footer{position:absolute;right:30pt;bottom:14pt;font-size:8pt}
      @media screen{body{background:#e9ecf1}.page{margin:16px auto;box-shadow:0 2px 10px rgba(0,0,0,.15)}}
    </style></head><body><div class="page">${photo ? `<img class="photo" src="${esc(photo)}" alt="">` : ''}
      <h2 class="first">Dados cadastrais</h2>${registry}
      ${table('Contatos para recado', ['Nome', 'Parentesco', 'Celular', 'Telefone'], contactRows, ['auto', '180pt', '70pt', '70pt'])}
      ${table('Escolas', ['Escola/Universidade', 'Classe/Curso', 'Série/Semestre', 'Início', 'Término', 'Contato'], schoolRows, ['auto', 'auto', 'auto', '46pt', '46pt', '56pt'])}
      ${table('Encaminhamento para entrevistas', ['Empresa', 'Data', 'Retorno'], interviewRows, ['200pt', '64pt', 'auto'])}
      ${table('Aprendizado prático', ['Empresa', 'Admissão', 'Demissão', 'Motivo Demiss.', 'Anotações'], contractRows, ['200pt', '46pt', '46pt', '85pt', 'auto'])}
      <footer>São Paulo, ${today.getDate()} de ${MONTHS[today.getMonth()]} de ${today.getFullYear()}</footer>
    </div><script>window.addEventListener('load',function(){setTimeout(function(){window.print()},300)})<\/script></body></html>`;

    popup.document.open();
    popup.document.write(html);
    popup.document.close();
  } catch (error) {
    popup.close();
    throw error;
  }
}

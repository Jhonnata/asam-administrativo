import { CrudRow } from '../crud/crud.models';
import { save, zip } from '../../shared/utils/table-export';
import { PdfLine, textPdf } from '../../shared/utils/text-pdf';
import { PublicId } from '../../core/public-id';

type Row = Record<string, any>;
type Get = <T>(path: string, params?: Record<string, string | number>) => Promise<T>;

const safeName = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'turma';
const csvCell = (value: unknown) => `"${String(value ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '""')}"`;
const stamp = (date = new Date()) => `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}-${String(date.getHours()).padStart(2, '0')}${String(date.getMinutes()).padStart(2, '0')}`;

function age(birthdate: unknown): string {
  const date = birthdate ? new Date(String(birthdate)) : null;
  if (!date || Number.isNaN(date.getTime())) return '';
  const now = new Date();
  let years = now.getFullYear() - date.getFullYear();
  if (now.getMonth() < date.getMonth() || (now.getMonth() === date.getMonth() && now.getDate() < date.getDate())) years--;
  return String(years);
}

const RESUME_HEADERS = ['turma', 'curso', 'aprendiz', 'cpf', 'email', 'telefone', 'cargo_desejado', 'resumo_profissional', 'endereco', 'idade', 'habilidades',
  'formacao_academica', 'cursos_e_certificacoes', 'experiencias', 'tema', 'template'];

/**
 * "Extrair Currículos" da lista de turmas (`classes.exportClassResumes`): um CSV (";" e BOM) com o currículo
 * principal de cada matriculado. Devolve a mensagem final do legado.
 */
export async function exportClassResumes(get: Get, row: CrudRow): Promise<string> {
  const subscribers = await get<Row[]>(`classes/${row['id']}/subscribers`, { all: 1 });
  if (!subscribers.length) throw new Error('Nenhum aprendiz matriculado nesta turma.');
  const rows: string[][] = [];
  let withoutResume = 0;
  let failed = 0;
  for (const subscriber of subscribers) {
    const apprentice = subscriber['apprentice']?.['id'] ?? subscriber['apprentice_id'];
    if (!apprentice) { failed++; continue; }
    try {
      const resume = (await get<Row[]>(`apprentices/${apprentice}/resumes`))[0];
      if (!resume) { withoutResume++; continue; }
      const content: Row = resume['content'] ?? resume['data'] ?? {};
      const personal: Row = content['personal'] ?? {};
      const education: Row = content['education'] ?? {};
      const list = (value: unknown) => (Array.isArray(value) ? value as Row[] : []);
      const join = (items: string[]) => items.map(item => item.trim()).filter(item => item && item !== '-' && item !== '()').join(' | ');
      const address = [personal['address'], personal['number'], personal['district'], personal['city'], personal['state']].filter(Boolean).join(', ');
      rows.push([
        String(row['name'] ?? `Turma ${row['id']}`), String(row['course_name'] ?? ''), String(personal['fullName'] ?? subscriber['apprentice']?.['name'] ?? ''),
        String(subscriber['apprentice']?.['cpf'] ?? ''), String(personal['email'] ?? subscriber['apprentice']?.['email'] ?? ''), String(personal['phone'] ?? ''),
        String(personal['desiredPosition'] ?? ''), String(personal['summary'] ?? ''), address, age(personal['birthdate']),
        join(list(content['skills']).map(skill => String(skill ?? ''))),
        join(list(education['academic']).map(item => `${item['course'] || item['level'] || ''} - ${item['institution'] || ''} (${item['year'] || ''}${item['semester'] ? ' | ' + item['semester'] : ''})`)),
        join(list(education['courses']).map(item => `${item['title'] || item['name'] || ''} - ${item['institution'] || ''} (${item['year'] || ''})`)),
        join(list(content['experiences']).map(item => `${item['position'] || ''} - ${item['company'] || ''} (${item['period'] || ''}) ${item['description'] || ''}`)),
        String(resume['theme'] ?? resume['selected_theme'] ?? ''), String(resume['template'] ?? resume['selected_template'] ?? ''),
      ]);
    } catch {
      failed++;
    }
  }
  if (!rows.length) throw new Error('Nenhum currículo encontrado para extração nesta turma.');
  const csv = [RESUME_HEADERS.join(';'), ...rows.map(cells => cells.map(csvCell).join(';'))].join('\r\n');
  save(new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8;' }), `curriculos-${safeName(String(row['name'] ?? `turma-${row['id']}`))}-${stamp()}.csv`);
  return `Extração concluída. ${rows.length} currículo(s) exportado(s).`
    + (withoutResume ? ` ${withoutResume} aprendiz(es) sem currículo.` : '')
    + (failed ? ` ${failed} registro(s) com falha.` : '');
}

/**
 * "Extrair testes de personalidade" (`classes.downloadPersonalityTestsZip`): um PDF por CPF com os testes
 * respondidos pelos aprendizes ativos da turma, num ZIP. Até 100 aprendizes ativos, como no legado.
 */
export async function downloadPersonalityZip(load: () => Promise<{ items: Row[]; active: number }>, classId: PublicId): Promise<string> {
  const { items, active } = await load();
  if (active > 100) throw new Error('A turma possui mais de 100 aprendizes ativos. Divida a seleção antes de exportar.');
  if (!items.length) throw new Error('Nenhum teste respondido foi encontrado para esta turma.');
  const groups = new Map<string, Row[]>();
  const failures: string[] = [];
  for (const item of items) {
    const cpf = String(item['cpf'] ?? '').replace(/\D/g, '');
    if (!cpf) failures.push(`aprendiz ${item['apprentice']?.['name'] ?? item['apprentice']?.['id']}: CPF ausente`);
    else groups.set(cpf, [...(groups.get(cpf) ?? []), item]);
  }
  const entries: [string, Uint8Array][] = [];
  for (const [cpf, tests] of groups) {
    const documents: PdfLine[][] = tests.map(item => {
      const result: Row = item['result'] ?? {};
      const averages: Row = result['averages'] && typeof result['averages'] === 'object' ? result['averages'] : {};
      const combinations: Row = result['combinations'] && typeof result['combinations'] === 'object' ? result['combinations'] : {};
      const completed = item['status'] === 'completed';
      return [
        { text: 'Teste de personalidade', size: 16, bold: true },
        { text: `Aprendiz: ${item['apprentice']?.['name'] ?? '-'} | CPF: ${cpf}`, gap: 6 },
        { text: item['test']?.['name'] ?? `Teste ${item['test']?.['id'] ?? ''}`, size: 13, bold: true, gap: 8 },
        { text: completed ? 'Resultado concluído' : `Resultado parcial — ${item['answers'] ?? 0} resposta(s)`, color: completed ? '#26734d' : '#a66b00', gap: 4 },
        ...Object.entries(averages).map(([key, value]) => ({ text: `${key}: ${value}%`, gap: 2 })),
        ...Object.entries(combinations).map(([key, value]) => ({ text: `${key}: ${value}%`, gap: 2 })),
      ];
    });
    try {
      entries.push([`${cpf}.pdf`, textPdf(documents)]);
    } catch {
      failures.push(`${cpf}: falha ao gerar PDF`);
    }
  }
  if (!entries.length) throw new Error(`Nenhum PDF foi gerado.${failures.length ? ` Falhas: ${failures.join('; ')}` : ''}`);
  save(new Blob([zip(entries)], { type: 'application/zip' }), `testes-personalidade-${classId}.zip`);
  return `Exportação concluída: ${entries.length} PDF(s).${failures.length ? ` Falhas: ${failures.join('; ')}` : ''}`;
}

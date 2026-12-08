/**
 * PDF só de texto, sem biblioteca: Helvetica (normal e negrito) em WinAnsi, que cobre os acentos do português,
 * A4 retrato com quebra de linha e de página automáticas. Serve para relatórios simples gerados no navegador
 * (ex.: os testes de personalidade de uma turma, que o legado gerava com o pdfmake).
 */
export interface PdfLine {
  text: string;
  size?: number;
  bold?: boolean;
  /** Cor em hexadecimal (#rrggbb). */
  color?: string;
  /** Espaço antes da linha, em pontos. */
  gap?: number;
}

const WIDTH = 595.28;
const HEIGHT = 841.89;
const MARGIN = 40;

/** Cada item de `documents` começa numa página nova (o "pageBreak: before" do pdfmake). */
export function textPdf(documents: PdfLine[][]): Uint8Array<ArrayBuffer> {
  const pages: string[] = [];
  for (const lines of documents) {
    let stream = '';
    let y = HEIGHT - MARGIN;
    for (const line of lines) {
      const size = line.size ?? 11;
      const leading = size * 1.35;
      let gap = line.gap ?? 0;
      for (const piece of wrap(line.text, size, line.bold)) {
        y -= gap + leading;
        gap = 0;
        if (y < MARGIN) {
          pages.push(stream);
          stream = '';
          y = HEIGHT - MARGIN - leading;
        }
        const [r, g, b] = rgb(line.color);
        stream += `BT /${line.bold ? 'F2' : 'F1'} ${size} Tf ${r} ${g} ${b} rg ${MARGIN} ${y.toFixed(2)} Td (${escape(piece)}) Tj ET\n`;
      }
    }
    pages.push(stream);
  }
  return build(pages);
}

/** Quebra pelo espaço com a largura média da Helvetica (0,5 em; 0,55 em no negrito). */
function wrap(text: string, size: number, bold?: boolean): string[] {
  const max = Math.floor((WIDTH - 2 * MARGIN) / (size * (bold ? 0.55 : 0.5)));
  const result: string[] = [];
  for (const paragraph of String(text).split('\n')) {
    let current = '';
    for (const word of paragraph.split(' ')) {
      if (current && (current + ' ' + word).length > max) {
        result.push(current);
        current = word;
      } else {
        current = current ? `${current} ${word}` : word;
      }
    }
    result.push(current);
  }
  return result;
}

function rgb(color?: string): [string, string, string] {
  const hex = /^#?([0-9a-f]{6})$/i.exec(color ?? '')?.[1] ?? '000000';
  return [0, 2, 4].map(start => (parseInt(hex.slice(start, start + 2), 16) / 255).toFixed(3)) as [string, string, string];
}

/** Texto em WinAnsi (o que não existe nele vira "?") com os parênteses e a barra escapados. */
function escape(text: string): string {
  let out = '';
  for (const char of text) {
    const code = char.codePointAt(0)!;
    const byte = code < 128 || (code >= 160 && code <= 255) ? code : (WIN_ANSI[char] ?? 63);
    const value = String.fromCharCode(byte);
    out += value === '(' || value === ')' || value === '\\' ? `\\${value}` : byte < 32 ? ' ' : value;
  }
  return out;
}

const WIN_ANSI: Record<string, number> = { '€': 128, '‚': 130, '„': 132, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151 };

function build(pages: string[]): Uint8Array<ArrayBuffer> {
  const objects: string[] = [];
  const pageIds = pages.map((_, index) => 5 + index * 2);
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`;
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  pages.forEach((stream, index) => {
    const id = pageIds[index];
    objects[id] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${WIDTH} ${HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${id + 1} 0 R >>`;
    objects[id + 1] = `<< /Length ${stream.length} >>\nstream\n${stream}endstream`;
  });
  let body = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (let id = 1; id < objects.length; id++) {
    offsets[id] = body.length;
    body += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xref = body.length;
  body += `xref\n0 ${objects.length}\n0000000000 65535 f \n${offsets.slice(1).map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}`;
  body += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  // Cada caractere já é um byte (WinAnsi), então o tamanho em caracteres é o tamanho em bytes.
  return Uint8Array.from(body, char => char.charCodeAt(0));
}

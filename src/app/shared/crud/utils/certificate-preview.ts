import { CrudRow } from '@shared/crud/models/crud.models';

const escape = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));

/** Texto do modelo com os curingas trocados pelos valores de exemplo do legado. */
export function sampleCertificateText(template: string): string {
  return template.replaceAll('{course}', 'Introdução ao Trabalho (Teste)').replaceAll('{startedAt}', '01/01/2023')
    .replaceAll('{endedAt}', '10/03/2023').replaceAll('{duration}', '200').replaceAll('{workload}', '70').replaceAll('{workloadPercent}', '15%');
}

/**
 * "Visualizar" do legado: A4 paisagem com a imagem de fundo, o texto de abertura, um nome de exemplo,
 * o texto do modelo e a data, alinhados como o modelo pede (esquerda, centro ou direita).
 */
export function previewCertificate(row: CrudRow, target: Window | null = window.open('', '_blank')): void {
  if (!target) return;
  const position = ['left', 'right'].includes(String(row['position'])) ? String(row['position']) : 'center';
  const left = position === 'right' ? 260 : position === 'left' ? 30 : 146;
  const today = new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  const image = row['image_url'] ? `<img class="bg" src="${escape(String(row['image_url']))}" alt="">` : '';
  const block = (top: number, size: number, text: string, extra = '') =>
    `<div class="block" style="top:${top}pt;font-size:${size}pt;${extra}">${text}</div>`;
  target.document.open();
  target.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Certificado</title><style>
    @page { size: A4 landscape; margin: 0 }
    * { box-sizing: border-box }
    body { margin: 0; font-family: Roboto, Arial, sans-serif; background: #eee }
    .page { position: relative; width: 842pt; height: 596pt; margin: 0 auto; background: #fff; overflow: hidden }
    .bg { position: absolute; inset: 0; width: 842pt; height: 596pt }
    .block { position: absolute; left: ${left}pt; width: 550pt; text-align: ${position}; color: #303038; white-space: pre-line }
    @media print { body { background: #fff } }
  </style></head><body><div class="page" data-position="${position}">${image}
    ${block(150, 20, 'A ASAM - Centro de Apoio ao Jovem confere o presente certificado ao (à)')}
    ${block(230, 35, 'Camilly Kathleen Freitas Nascimento', 'color:#25476a;font-weight:bold')}
    ${block(330, 17, escape(sampleCertificateText(String(row['template'] ?? ''))) + `<div style="font-size:15pt;margin-top:10pt">São Paulo, ${today}.</div>`)}
  </div></body></html>`);
  target.document.close();
}

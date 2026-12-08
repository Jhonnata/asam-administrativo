import { escapeXml, photoDataUrl } from '../employees/employee-badge';

/** O que o crachá do aprendiz usa da linha do contrato. */
export interface BadgeContract {
  apprentice?: { name?: string | null; social_name?: string | null; ra?: string | null; rg?: string | null; photo_url?: string | null } | null;
  partner?: { name?: string | null } | null;
}

const BLUE = '#25476a';

/**
 * "Crachá avulso" do legado (`contract.badges.labels.js`): a arte única com nome, RG, MA (matrícula) e empresa
 * centralizados e a foto no canto, nas mesmas posições (pt) do pdfmake. O PDF sai pela impressão do navegador.
 */
export async function printApprenticeBadge(contract: BadgeContract): Promise<void> {
  const apprentice = contract.apprentice ?? {};
  const photo = await photoDataUrl(apprentice.photo_url ?? null, 'assets/apprentice/picture-upload.png');
  const line = (top: number, text: string, size: number) =>
    `<div class="t" style="top:${top}pt;font-size:${size}pt">${escapeXml(text)}</div>`;
  await printPage(`Crachá · ${apprentice.name ?? ''}`, `
    <img src="assets/apprentice/badge-v1.jpg" alt="" style="position:absolute;left:15pt;top:15pt;width:160pt">
    ${line(160, apprentice.name ?? '', 8)}
    ${line(175, `RG: ${apprentice.rg ?? ''}`, 8)}
    ${line(185, `MA: ${apprentice.ra ?? ''}`, 8)}
    ${line(194, contract.partner?.name ?? '', 7)}
    <img src="${photo}" alt="" style="position:absolute;left:120pt;top:22pt;width:58pt;height:58pt;object-fit:contain">`,
    '.t { position:absolute; left:15pt; width:160pt; text-align:center; color:' + BLUE + '; font-weight:bold; }');
}

/**
 * "Crachá avulso V2" (`contract.badges.render.js`): frente e verso em SVG (foto e RA nos curingas), o nome em
 * maiúsculas na frente (com o nome social em destaque quando houver) e a empresa no verso.
 */
export async function printApprenticeBadgeV2(contract: BadgeContract): Promise<void> {
  const apprentice = contract.apprentice ?? {};
  const [front, back] = await Promise.all(['front', 'back'].map(side => fetch(`assets/apprentice/badge-v2-${side}.svg`).then(response => {
    if (!response.ok) throw new Error('Não foi possível carregar o modelo do crachá.');
    return response.text();
  })));
  // Dentro do SVG aberto como imagem só valem data URLs; sem foto entra a imagem padrão do legado.
  const photo = await photoDataUrl(apprentice.photo_url ?? null, '') || await photoDataUrl(new URL('assets/apprentice/badge-photo.jpg', document.baseURI).href);
  const values: Record<string, string> = { image: photo, ra: escapeXml(apprentice.ra ?? ''), raX: '81.75' };
  const fill = (svg: string) => svg.replace(/\{(image|ra|raX)\}/g, (_, key: string) => values[key]);
  const urls = [fill(front), fill(back)].map(svg => URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })));
  const name = (apprentice.name ?? '').toUpperCase();
  const social = (apprentice.social_name ?? '').toUpperCase();
  const top = social ? 215 : 185;
  const block = (left: number, y: number, width: number, size: number, text: string, extra = '') =>
    `<div style="position:absolute;left:${left}pt;top:${y}pt;width:${width}pt;text-align:center;font-size:${size}pt;color:${BLUE};${extra}">${escapeXml(text)}</div>`;
  try {
    await printPage(`Crachá · ${apprentice.name ?? ''}`, `
      <img src="${urls[0]}" alt="Frente" style="position:absolute;left:15pt;top:15pt;width:160pt">
      <img src="${urls[1]}" alt="Verso" style="position:absolute;left:180pt;top:15pt;width:160pt">
      ${social ? block(25, top - 32, 145, 12, social, 'font-weight:bold')
        + `<div style="position:absolute;left:45pt;top:${top - 21.5}pt;width:100pt;border-top:3pt solid ${BLUE}"></div>`
        + block(25, top - 20, 145, 7, 'NOME SOCIAL', 'font-style:italic;color:#000') : ''}
      ${block(25, top, 140, 14, name, 'font-weight:bold')}
      ${block(200, 100, 120, 10, (contract.partner?.name ?? '').toUpperCase(), 'font-weight:bold')}`);
  } finally {
    setTimeout(() => urls.forEach(url => URL.revokeObjectURL(url)), 60_000);
  }
}

/** Página A4 num iframe escondido, com o rodapé "São Paulo, {data}" do legado, e abre a impressão. */
async function printPage(title: string, body: string, style = ''): Promise<void> {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  const today = new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  doc.open();
  doc.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><base href="${document.baseURI}"><title>${escapeXml(title)}</title><style>
    @page { size: A4; margin: 0; }
    html, body { margin: 0; width: 210mm; height: 296mm; position: relative; font-family: Roboto, Arial, sans-serif; line-height: 1.15; }
    footer { position: absolute; bottom: 12pt; right: 30pt; font-size: 8pt; }
    ${style}
  </style></head><body>${body}<footer>São Paulo, ${today}</footer></body></html>`);
  doc.close();
  const win = frame.contentWindow!;
  const cleanup = () => setTimeout(() => frame.remove(), 500);
  await Promise.all(Array.from(doc.images).map(image => image.complete ? Promise.resolve() : new Promise(resolve => { image.onload = image.onerror = resolve; })));
  win.addEventListener('afterprint', cleanup, { once: true });
  win.focus();
  win.print();
  setTimeout(() => frame.isConnected && cleanup(), 60_000);
}

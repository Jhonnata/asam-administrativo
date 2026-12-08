/**
 * Crachá do funcionário (frente e verso), como o do legado (`employee.badges.js`): os mesmos SVGs com curingas
 * (`{firstName}`, `{designation1}`…) e as mesmas regras de quebra e tamanho de fonte. O legado gerava com pdfmake e
 * sempre punha uma imagem genérica no lugar da foto; aqui entra a foto do funcionário (ou uma silhueta) e o PDF sai
 * pela impressão do navegador, em A4, com cada lado em 140,27 pt de largura como no original.
 */

export interface BadgeEmployee {
  name: string;
  department_name: string | null;
  designation_name: string | null;
  photo_url: string | null;
}

const SILHOUETTE = `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 85 97"><rect width="85" height="97" fill="#e5e9f0"/><circle cx="42.5" cy="36" r="17" fill="#b8c2d1"/><path d="M8 97c3-22 18-33 34.5-33S74 75 77 97z" fill="#b8c2d1"/></svg>')}`;

let templates: Promise<[string, string]> | null = null;

export async function printEmployeeBadge(employee: BadgeEmployee): Promise<void> {
  templates ??= Promise.all(['front', 'back'].map(side => fetch(`assets/employee/badge-${side}.svg`).then(response => {
    if (!response.ok) throw new Error('Não foi possível carregar o modelo do crachá.');
    return response.text();
  }))) as Promise<[string, string]>;
  let front: string;
  let back: string;
  try {
    [front, back] = await templates;
  } catch (error: unknown) {
    templates = null;
    throw error;
  }
  const values = badgeValues(employee, await photoDataUrl(employee.photo_url));
  const urls = [fill(front, values), fill(back, values)].map(svg => URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })));
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.open();
  doc.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Crachá · ${escapeHtml(employee.name)}</title><style>
    @page { size: A4; margin: 15pt; }
    body { margin: 0; font: 8pt Arial, sans-serif; }
    .badge { display: flex; gap: 5pt; }
    .badge img { width: 140.27pt; height: 245.47pt; }
    footer { position: fixed; bottom: 0; right: 30pt; }
  </style></head><body><div class="badge"><img src="${urls[0]}" alt="Frente"><img src="${urls[1]}" alt="Verso"></div>
  <footer>São Paulo, ${new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}</footer></body></html>`);
  doc.close();
  const win = frame.contentWindow!;
  const cleanup = () => setTimeout(() => { frame.remove(); urls.forEach(url => URL.revokeObjectURL(url)); }, 500);
  await Promise.all(Array.from(doc.images).map(image => image.complete ? Promise.resolve() : new Promise(resolve => { image.onload = image.onerror = resolve; })));
  win.addEventListener('afterprint', cleanup, { once: true });
  win.focus();
  win.print();
  setTimeout(() => frame.isConnected && cleanup(), 60_000);
}

/** Os curingas do SVG, com as regras de tamanho do legado. */
export function badgeValues(employee: BadgeEmployee, image: string): Record<string, string> {
  const [firstName = '', ...lastNames] = (employee.name ?? '').trim().toUpperCase().split(/\s+/);
  const rest = lastNames.join(' ');
  const [remainingName1, remainingName2] = splitText(rest, 25);
  const [designation1, designation2] = splitText(employee.designation_name ?? '', 20);
  const department = (employee.department_name ?? '').toUpperCase().trim();
  return {
    image,
    firstName: escapeXml(firstName),
    firstNameSize: firstName.length > 14 ? '11.5' : firstName.length > 10 ? '12.5' : '14.2',
    remainingName1: escapeXml(remainingName1),
    remainingName2: escapeXml(remainingName2),
    remainingNameY: remainingName2 ? '183' : '187.885289',
    remainingNameSize: rest.length > 25 ? '8' : rest.length > 18 ? '10' : '11.5',
    designation1: escapeXml(designation1),
    designation2: escapeXml(designation2),
    designationY: designation2 ? '208.359652' : '213.5',
    designationSize: designation2.length > 25 ? '6.5' : '9.3',
    department: escapeXml(department),
    departmentSize: department.length > 28 ? '4.8' : '6.5',
    backDepartmentSize: department.length > 28 ? '6' : '7.5',
    backDesignation1: escapeXml(designation1.toUpperCase()),
    backDesignation2: escapeXml(designation2.toUpperCase()),
    backDesignationY: designation2 ? '164' : '168',
    backDesignationSize: designation2.length > 25 ? '6.5' : '7.5',
  };
}

/** Quebra em duas linhas pelas palavras, com a primeira até `max` caracteres. */
export function splitText(text: string, max: number): [string, string] {
  if (text.length <= max) return [text, ''];
  const words = text.split(/\s+/);
  let first = words.shift() ?? '';
  while (words.length && `${first} ${words[0]}`.length <= max) first += ` ${words.shift()}`;
  return [first, words.join(' ')];
}

function fill(svg: string, values: Record<string, string>): string {
  return svg.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

/** A foto vira data URL: o SVG carregado como imagem não busca arquivos externos. */
export async function photoDataUrl(url: string | null, fallback = SILHOUETTE): Promise<string> {
  if (!url) return fallback;
  try {
    const response = await fetch(url);
    if (!response.ok) return fallback;
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  } catch {
    return fallback;
  }
}

export function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!);
}

function escapeHtml(value: string): string {
  return escapeXml(value);
}

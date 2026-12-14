import { access, readdir, mkdir, rename, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoot = path.join(root, 'src');
const appRoot = path.join(sourceRoot, 'app');
const moveMap = new Map();
const originalFiles = new Set();

async function collect(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collect(fullPath));
    else files.push(fullPath);
  }
  return files;
}

async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

function addFile(from, to) {
  moveMap.set(path.resolve(appRoot, from), path.resolve(appRoot, to));
}

async function addDirectory(from, to) {
  const source = path.resolve(appRoot, from);
  const target = path.resolve(appRoot, to);
  if (!await exists(source)) {
    if (await exists(target)) return;
    throw new Error(`Diretório de origem não encontrado: ${path.relative(root, source)}`);
  }
  const files = await collect(source);
  for (const file of files) {
    const destination = path.join(target, path.relative(source, file));
    moveMap.set(file, destination);
  }
}

for (const file of await collect(sourceRoot)) {
  originalFiles.add(path.resolve(file));
}

await addDirectory('components/app', '.');
await addDirectory('shared/layouts/admin', 'layout');

for (const [from, to] of [
  ['features/auth/states/auth.store.ts', 'core/services/auth.store.ts'],
  ['features/auth/services/auth.service.ts', 'core/services/auth.service.ts'],
  ['features/auth/services/auth.interceptor.ts', 'core/interceptors/auth.interceptor.ts'],
  ['features/auth/guards/auth.guard.ts', 'core/guards/auth.guard.ts'],
  ['features/auth/models/auth.models.ts', 'core/models/auth.models.ts'],
  ['core/api-error.ts', 'core/models/api-error.ts'],
  ['core/api-url.ts', 'core/services/api-url.ts'],
  ['core/case.ts', 'core/utils/case.ts'],
  ['core/echarts.ts', 'core/utils/echarts.ts'],
  ['core/format.ts', 'core/utils/format.ts'],
  ['core/grid-api.interceptor.ts', 'core/interceptors/grid-api.interceptor.ts'],
  ['core/grid-comments.ts', 'shared/grid/services/grid-comments.ts'],
  ['core/public-id.ts', 'core/utils/public-id.ts'],
  ['core/remote-table.ts', 'shared/grid/utils/remote-table.ts'],
  ['core/v2-error.interceptor.ts', 'core/interceptors/v2-error.interceptor.ts'],
  ['core/v2-table.ts', 'shared/grid/utils/v2-table.ts'],
  ['features/crud/crud-form.utils.ts', 'shared/crud/utils/crud-form.utils.ts'],
  ['features/crud/crud-table.utils.ts', 'shared/crud/utils/crud-table.utils.ts'],
  ['features/classes/states/certificate-issue.store.ts', 'shared/states/certificate-issue.store.ts'],
  ['features/classes/configs/certificate-issue.configs.ts', 'shared/configs/certificate-issue.configs.ts'],
  ['features/classes/models/certificate-issue.models.ts', 'shared/models/certificate-issue.models.ts'],
  ['features/apprentices/states/relation-form.store.ts', 'shared/states/relation-form.store.ts'],
  ['features/apprentices/models/apprentice-relation-form.models.ts', 'shared/models/apprentice-relation-form.models.ts'],
  ['features/dashboard/states/dashboard.store.ts', 'shared/states/dashboard.store.ts'],
  ['features/dashboard/services/dashboard.service.ts', 'shared/services/dashboard.service.ts'],
  ['features/dashboard/models/dashboard.metrics.ts', 'shared/models/dashboard.metrics.ts'],
  ['features/dashboard/models/dashboard.models.ts', 'shared/models/dashboard.models.ts'],
  ['features/settings/configs/lookup.configs.ts', 'shared/lookups/configs/lookup.configs.ts'],
  ['features/settings/models/lookup.models.ts', 'shared/lookups/models/lookup.models.ts'],
  ['features/settings/states/lookup.store.ts', 'shared/lookups/states/lookup.store.ts'],
  ['features/settings/settings-exports.ts', 'shared/lookups/settings-exports.ts'],
  ['features/courses/certificate-preview.ts', 'shared/crud/utils/certificate-preview.ts'],
  ['features/questions/question-styles.ts', 'shared/configs/question-styles.ts'],
  ['features/questions/question-alternatives.config.ts', 'features/crud/configs/question-alternatives.config.ts'],
  ['features/personality/configs/personality-traits.configs.ts', 'shared/configs/personality-traits.configs.ts'],
  ['features/personality/models/personality-traits.models.ts', 'shared/models/personality-traits.models.ts'],
  ['features/crud/configs/crud-table.configs.ts', 'shared/crud/configs/crud-table.configs.ts'],
  ['shared/services/theme.service.ts', 'layout/services/theme.service.ts'],
  ['features/apprentices/models/apprentice-record.ts', 'shared/services/apprentice-record.ts'],
]) {
  addFile(from, to);
}

for (const [from, to] of [
  ['features/crud/components', 'shared/crud/components'],
  ['features/crud/pages', 'shared/crud/pages'],
  ['features/crud/models', 'shared/crud/models'],
  ['features/crud/states', 'shared/crud/states'],
  ['features/classes/components/certificate-issue', 'shared/components/certificate-issue'],
  ['features/apprentices/components/apprentice-relation-form', 'shared/components/apprentice-relation-form'],
  ['features/settings/components/lookup-form', 'shared/lookups/components/lookup-form'],
  ['features/settings/components/lookup-table', 'shared/lookups/components/lookup-table'],
  ['features/settings/pages/lookup-page', 'shared/lookups/pages/lookup-page'],
  ['shared/components/theme-menu', 'layout/components/theme-menu'],
]) {
  await addDirectory(from, to);
}

for (const [from, to] of [...moveMap]) {
  if (!originalFiles.has(from)) {
    if (originalFiles.has(to)) {
      moveMap.delete(from);
      continue;
    }
    throw new Error(`Origem não encontrada: ${path.relative(root, from)}`);
  }
  if (from !== to && originalFiles.has(to)) throw new Error(`Destino já existe: ${path.relative(root, to)}`);
}

for (const [from, to] of moveMap) {
  if (from === to) continue;
  await mkdir(path.dirname(to), { recursive: true });
  await rename(from, to);
}

function resolveImport(source, specifier) {
  const base = path.resolve(path.dirname(source), specifier);
  const candidates = [base, `${base}.ts`, `${base}.tsx`, `${base}.js`, `${base}.mjs`, path.join(base, 'index.ts'), path.join(base, 'index.tsx')];
  return candidates.find(candidate => originalFiles.has(candidate));
}

function appLayer(file) {
  const relative = path.relative(appRoot, file).split(path.sep);
  return relative[0] ?? '';
}

function aliasFor(file) {
  const relative = path.relative(appRoot, file).split(path.sep).join('/');
  const [layer, ...segments] = relative.split('/');
  if (!['core', 'shared', 'layout', 'features'].includes(layer)) return null;
  const modulePath = segments.join('/').replace(/(?:\.d)?\.(?:tsx?|mjs?|js)$/, '').replace(/\/index$/, '');
  return `@${layer}${modulePath ? `/${modulePath}` : ''}`;
}

function relativeSpecifier(from, to) {
  const withoutExtension = to.replace(/(?:\.d)?\.(?:tsx?|mjs?|js)$/, '').replace(/\/index$/, '');
  let relative = path.relative(path.dirname(from), withoutExtension).split(path.sep).join('/');
  if (!relative.startsWith('.')) relative = `./${relative}`;
  return relative;
}

const files = await collect(sourceRoot);
let rewrittenImports = 0;
const aliasMoves = [
  ['@core/services/grid-comments', '@shared/grid/services/grid-comments'],
  ['@core/utils/remote-table', '@shared/grid/utils/remote-table'],
  ['@core/utils/v2-table', '@shared/grid/utils/v2-table'],
  ['@shared/services/theme.service', '@layout/services/theme.service'],
  ['@shared/components/theme-menu', '@layout/components/theme-menu'],
  ['@features/apprentices/models/apprentice-record', '@shared/services/apprentice-record'],
];
for (const file of files.filter(file => /\.tsx?$/.test(file))) {
  const currentSource = path.resolve(file);
  const originalSource = [...moveMap].find(([, destination]) => destination === currentSource)?.[0] ?? currentSource;
  let content = await readFile(file, 'utf8');
  let updated = content.replace(/(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.{1,2}\/[^'"]+)\2/g, (match, prefix, quote, specifier) => {
    const originalTarget = resolveImport(originalSource, specifier);
    if (!originalTarget) return match;
    const destinationTarget = moveMap.get(originalTarget) ?? originalTarget;
    const sourceLayer = appLayer(currentSource);
    const targetLayer = appLayer(destinationTarget);
    const alias = sourceLayer !== targetLayer ? aliasFor(destinationTarget) : null;
    const replacement = alias ?? relativeSpecifier(currentSource, destinationTarget);
    if (replacement === specifier) return match;
    rewrittenImports++;
    return `${prefix}${quote}${replacement}${quote}`;
  });
  for (const [from, to] of aliasMoves) {
    if (updated.includes(from)) {
      updated = updated.replaceAll(from, to);
      rewrittenImports++;
    }
  }
  if (updated !== content) await writeFile(file, updated, 'utf8');
}

console.log(`Movidos ${moveMap.size} arquivos; corrigidos ${rewrittenImports} imports relativos.`);
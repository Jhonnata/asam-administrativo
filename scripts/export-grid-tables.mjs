/**
 * Gera a carga inicial do catálogo de tabelas da API (`grid_tables`) a partir das configs das telas
 * (`CrudConfig`): chave sem a versão das preferências, título, módulo, endpoint, campo de id e colunas.
 * Uso: node scripts/export-grid-tables.mjs <arquivo-de-saida.json>
 * Na API: salve em `database/grid-tables.json` e rode `php artisan grid:import-tables` (só cria as que faltam).
 */
import { build } from 'esbuild';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const out = process.argv[2];
if (!out) { console.error('Informe o arquivo de saída.'); process.exit(1); }

const entry = `
export * as crud from './src/app/features/crud/crud.configs';
export * as classes from './src/app/features/crud/classes.configs';
export * as documents from './src/app/features/crud/documents.configs';
export * as evaluations from './src/app/features/crud/evaluations.configs';
export * as partners from './src/app/features/crud/partners.configs';
export * as reports from './src/app/features/crud/reports.configs';
export * as selection from './src/app/features/crud/selection.configs';
export * as site from './src/app/features/crud/site.configs';
export * as overview from './src/app/features/classes/overview/class-overview.configs';
export * as alternatives from './src/app/features/questions/question-alternatives.config';
`;
const dir = mkdtempSync(join(tmpdir(), 'grid-tables-'));
const bundle = join(dir, 'configs.mjs');
await build({
  stdin: { contents: entry, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', outfile: bundle, logLevel: 'error',
  plugins: [{
    name: 'only-configs',
    setup(b) {
      // Componentes (carregados por import() nas configs) e pacotes Angular não entram: só os dados.
      b.onResolve({ filter: /\.component$|^@angular|^@algures|^rxjs|^zone/ }, args => ({ path: args.path, external: true }));
    },
  }],
});
const modules = await import(pathToFileURL(bundle).href);

const TYPES = { date: 'date', datetime: 'datetime', number: 'number', money: 'currency', bool: 'bool', tone: 'tone' };
const INLINE = { switch: 'switcher', select: 'select', textarea: 'textbox', date: 'date' };
const stable = key => key.replace(/-v\d+$/, '');
const tables = new Map();

const add = config => {
  if (!config || typeof config !== 'object' || !config.tableKey || !config.resource || !Array.isArray(config.columns)) return;
  const key = stable(config.tableKey);
  if (tables.has(key)) return;
  tables.set(key, {
    key, title: config.plural, module: config.module, endpoint: config.resource, id_field: config.idKey ?? 'id',
    sub_table: config.subTable ?? null, sub_table_param: config.subTable ? 'id' : null,
    columns: config.columns.map(column => ({
      field: column.key, label: column.label,
      type: typeof column.inline === 'string' && INLINE[column.inline] ? INLINE[column.inline] : TYPES[column.kind] ?? 'text',
      width: column.width ?? null, align: column.align ?? null, sort: column.sort ?? null, editable: Boolean(column.inline),
    })),
  });
};

for (const module of Object.values(modules)) {
  for (const value of Object.values(module)) {
    add(value);
    for (const tab of value?.tabs ?? []) add(tab.crud);
  }
}

writeFileSync(out, JSON.stringify([...tables.values()], null, 2) + '\n');
console.log(`${tables.size} tabelas em ${out}`);

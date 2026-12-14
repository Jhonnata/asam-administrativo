import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import boundaries from 'eslint-plugin-boundaries';
import tseslint from 'typescript-eslint';

const root = dirname(fileURLToPath(import.meta.url));
const features = [
  'access', 'admission', 'apprentices', 'audit', 'auth', 'class-groups', 'classes', 'contracts', 'courses',
  'dashboard', 'employees', 'files', 'interviews', 'knowledge-tests', 'partners', 'personality', 'questions',
  'reports', 'selection', 'settings', 'users',
];

const elements = [
  { type: 'core', pattern: 'src/app/core/**' },
  { type: 'shared', pattern: 'src/app/shared/**' },
  { type: 'layout', pattern: 'src/app/layout/**' },
  { type: 'catalog', pattern: 'src/app/features/crud/configs/**' },
  { type: 'feature-crud', pattern: 'src/app/features/crud/**' },
  ...features.map(feature => ({ type: `feature-${feature}`, pattern: `src/app/features/${feature}/**` })),
];

const policies = [
  { from: { element: { type: 'core' } }, allow: { to: { element: { types: ['core', 'environment'] } } } },
  { from: { element: { type: 'shared' } }, allow: { to: { element: { types: ['shared', 'core'] } } } },
  { from: { element: { type: 'layout' } }, allow: { to: { element: { types: ['layout', 'shared', 'core'] } } } },
  {
    from: { element: { type: 'catalog' } },
    allow: { to: { element: { types: ['catalog', 'core', 'shared', 'feature-classes', 'feature-class-groups', 'feature-courses', 'feature-knowledge-tests', 'feature-partners', 'feature-contracts', 'feature-admission', 'feature-selection', 'feature-questions', 'feature-personality'] } } },
  },
  {
    from: { element: { type: 'feature-crud' } },
    allow: { to: { element: { types: ['feature-crud', 'catalog', 'core', 'shared', 'layout'] } } },
  },
  ...features.map(feature => ({
    from: { element: { type: `feature-${feature}` } },
    allow: {
      to: {
        element: {
          types: feature === 'selection'
            ? ['feature-selection', 'feature-interviews', 'catalog', 'core', 'shared', 'layout']
            : [`feature-${feature}`, 'catalog', 'core', 'shared', 'layout'],
        },
      },
    },
  })),
];

export default [{
  files: ['src/**/*.ts'],
  ignores: ['src/**/*.spec.ts'],
  languageOptions: { parser: tseslint.parser, parserOptions: { sourceType: 'module' } },
  plugins: { boundaries },
  settings: {
    'boundaries/root-path': root,
    'boundaries/elements': elements,
    'import/resolver': { typescript: { project: './tsconfig.app.json' } },
  },
  rules: {
    'boundaries/dependencies': ['error', { default: 'disallow', policies }],
  },
}];
import { ApiUser } from '../../auth/models/auth.models';
import { ModuleFilter } from '../models/permissions-page.models';

/** Raiz do menu no seletor de grupo; a API recebe null. */
export const MENU_ROOT = 0;

export const MODULE_FILTERS: { id: ModuleFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'on', label: 'Com acesso' },
  { id: 'off', label: 'Sem acesso' },
];

export const USER_TYPE_LABELS: Record<ApiUser['type'], string> = { employee: 'Funcionário', partner: 'Empresa', dev: 'Desenvolvedor' };

/** Ícone de cada módulo pela chave (traço SVG 24×24); o padrão é uma caixa. */
const MODULE_ICONS: [RegExp, string][] = [
  [/access|permission|security/, 'M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z'],
  [/user|employee|staff/, 'M16 19v-1a4 4 0 00-8 0v1M12 11a3 3 0 100-6 3 3 0 000 6M20 19v-1a3 3 0 00-2-2.8M17 5.2a3 3 0 010 5.6'],
  [/apprentice|candidate|applicant/, 'M3 9l9-5 9 5-9 5zM6 11v5c3 2 9 2 12 0v-5'],
  [/class|lesson|course|school/, 'M4 5h16v11H4zM8 20h8M12 16v4'],
  [/partner|company|contract/, 'M4 8h16v11H4zM9 8V5h6v3M4 13h16'],
  [/report|dashboard|stat/, 'M4 19V9M10 19V5M16 19v-7M22 19H2'],
  [/document|file|certificate/, 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5'],
  [/selection|interview|process/, 'M10 4a6 6 0 104.5 10L20 19.5M7 10h6'],
  [/setting|config|lookup/, 'M12 15a3 3 0 100-6 3 3 0 000 6zM19 12l2-1-1-3-2 .2-1.3-1.3.2-2-3-1-1 2h-1.8l-1-2-3 1 .2 2L6 8.2 4 8 3 11l2 1v1.8l-2 1 1 3 2-.2 1.3 1.3-.2 2 3 1 1-2h1.8l1 2 3-1-.2-2 1.3-1.3 2 .2 1-3-2-1z'],
  [/game|canvas|quiz/, 'M6 9h12a3 3 0 013 3v3a3 3 0 01-5 2l-1-1H9l-1 1a3 3 0 01-5-2v-3a3 3 0 013-3zM8 11v3M6.5 12.5h3M16 12h.01M18 14h.01'],
  [/occurrence|alert|notice/, 'M12 7v5M12 16h.01M10.3 3.9L2.5 17.5A2 2 0 004.2 20.5h15.6a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z'],
];
const DEFAULT_ICON = 'M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10';

export const moduleIcon = (key: string): string => MODULE_ICONS.find(([pattern]) => pattern.test(key))?.[1] ?? DEFAULT_ICON;

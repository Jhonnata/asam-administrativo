/** Preferências de layout do admin (mesma ideia do painel "Layout e menu" do dashprocess). */
export type ThemePreference = 'light' | 'dark' | 'system';
export type NavColorId = 'asam' | 'unip' | 'navy' | 'graphite' | 'teal' | 'violet' | 'wine' | 'coffee' | 'night';
export type AccentId = 'blue' | 'teal' | 'violet' | 'graphite' | 'orange';

export interface LayoutSettings {
  theme: ThemePreference;
  navColor: NavColorId;
  accent: AccentId;
  navMode: 'maxi' | 'mini';
  stickyHeader: boolean;
  showProfile: boolean;
  width: 'fluid' | 'centered';
  /** Grupos do menu lateral fechados pelo usuário (pelo título do grupo). */
  closedGroups: string[];
}

export const LAYOUT_DEFAULTS: LayoutSettings = {
  theme: 'system',
  navColor: 'asam',
  accent: 'blue',
  navMode: 'maxi',
  stickyHeader: true,
  showProfile: true,
  width: 'fluid',
  closedGroups: [],
};

/** Cores da barra lateral; o texto do menu é sempre claro, por isso só tons escuros. */
export const NAV_COLORS: { id: NavColorId; text: string; bg: string }[] = [
  { id: 'asam', text: 'ASAM', bg: '#1f344b' },
  { id: 'unip', text: 'UNIP', bg: '#003b71' },
  { id: 'navy', text: 'Marinho', bg: '#265588' },
  { id: 'graphite', text: 'Grafite', bg: '#3f4651' },
  { id: 'teal', text: 'Verde-azulado', bg: '#1d6b64' },
  { id: 'violet', text: 'Violeta', bg: '#4b3a7a' },
  { id: 'wine', text: 'Vinho', bg: '#6e2a3d' },
  { id: 'coffee', text: 'Café', bg: '#5b4a3f' },
  { id: 'night', text: 'Noite', bg: '#141a22' },
];

/**
 * Cor de destaque (botões, abas, switchers). Cada uma tem a versão do tema claro e a do escuro:
 * `[base, hover, fundo suave]`.
 */
export const ACCENTS: { id: AccentId; text: string; light: [string, string, string]; dark: [string, string, string] }[] = [
  { id: 'blue', text: 'Azul', light: ['#3d6fa8', '#335f92', '#eef3f9'], dark: ['#3d8bdf', '#63a4ea', 'rgb(61 139 223 / .16)'] },
  { id: 'teal', text: 'Verde-azulado', light: ['#2b7a73', '#236660', '#eaf5f3'], dark: ['#2fa89c', '#4cc2b6', 'rgb(47 168 156 / .16)'] },
  { id: 'violet', text: 'Violeta', light: ['#6656b8', '#56479f', '#f0eefa'], dark: ['#8b7ce0', '#a396ea', 'rgb(139 124 224 / .16)'] },
  { id: 'graphite', text: 'Grafite', light: ['#4b5563', '#3c444f', '#f0f2f4'], dark: ['#8a94a3', '#a3acb8', 'rgb(138 148 163 / .16)'] },
  { id: 'orange', text: 'Laranja', light: ['#c2611f', '#a9541a', '#fcf1e9'], dark: ['#e98a45', '#f0a066', 'rgb(233 138 69 / .16)'] },
];

/** Chave das preferências na API (`me/preferences/{chave}`) e no cache do navegador. */
export const PREFERENCES_KEY = 'admin-layout';

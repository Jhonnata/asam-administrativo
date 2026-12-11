/**
 * Combinações de classes Tailwind usadas em várias telas (mesmo visual do dashprocess).
 * Nos templates: `[class]="ui.card"`, `[class]="tag('g')"`; o resto das classes fica direto no HTML.
 */
export type Tone = 'b' | 'g' | 'r' | 'a' | 'n';

const TONES: Record<Tone, string> = {
  b: 'bg-unip-light text-unip',
  g: 'bg-teal-pale text-teal',
  r: 'bg-bad-bg text-bad',
  a: 'bg-warn-bg text-warn',
  n: 'bg-chip text-ink-2',
};

const TAG = 'inline-flex items-center px-2 py-0.5 rounded-[20px] text-[10.5px] font-semibold whitespace-nowrap';
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#0073ea]';
const BTN = `inline-flex items-center justify-center gap-[5px] min-h-8 font-[inherit] cursor-pointer transition-[background,border-color,color] duration-150 disabled:opacity-50 disabled:cursor-default ${FOCUS}`;

/** Selo colorido (situação, perfil, contagem). */
export const tag = (tone: Tone | string): string => `${TAG} ${TONES[tone as Tone] ?? TONES.n}`;

export const ui = {
  /** Botões */
  btnPrimary: `${BTN} px-4 py-1.5 bg-unip border-[1.5px] border-unip rounded-[7px] text-white text-[12px] font-semibold hover:enabled:bg-unip-2 hover:enabled:border-unip-2`,
  btnOutline: `${BTN} px-3 py-1.5 bg-card border-[1.5px] border-line rounded-[7px] text-ink-2 text-[12px] font-medium hover:enabled:border-unip hover:enabled:text-unip max-md:min-h-9 max-md:px-2.5`,
  btnIcon: `${BTN} w-8 p-0 bg-card border-[1.5px] border-line rounded-[7px] text-ink-2 hover:enabled:border-unip hover:enabled:text-unip [&_svg]:size-[15px] max-md:w-9 max-md:min-h-9`,
  btnLink: `p-0 border-0 bg-transparent text-unip font-[inherit] text-[11.5px] font-semibold cursor-pointer no-underline whitespace-nowrap hover:underline ${FOCUS}`,

  /** Painel moderno (turmas): cantos grandes, sem borda, sombra suave. */
  panel: 'bg-card rounded-[20px] shadow-[0_1px_2px_rgb(16_24_40/.04),0_6px_20px_rgb(16_24_40/.05)] overflow-hidden min-w-0',
  /** Abas em pílula dentro de uma trilha suave. */
  /** Alternância pequena e quadradinha (filtros como "Mostrar Todas"). */
  segTabs: 'inline-flex gap-0.5 p-0.5 rounded-[7px] border border-line bg-soft',
  segTab: 'px-2.5 py-1 rounded-[5px] border-0 bg-transparent text-ink-3 font-[inherit] text-[11px] font-medium leading-none cursor-pointer transition-colors hover:text-ink aria-pressed:bg-card aria-pressed:text-unip aria-pressed:font-semibold aria-pressed:shadow-sm',
  pillTabs: 'inline-flex max-w-full gap-1 p-1 rounded-full bg-chip overflow-x-auto [scrollbar-width:none]',
  pillTab: 'shrink-0 px-4 py-1.5 rounded-full border-0 bg-transparent text-ink-2 font-[inherit] text-[12px] font-medium cursor-pointer transition-colors hover:text-ink aria-pressed:bg-card aria-pressed:text-unip aria-pressed:font-semibold aria-pressed:shadow-sm',

  /** Cartão com cabeçalho e corpo */
  card: 'bg-card border border-line rounded-[10px] overflow-hidden min-w-0 @container/card',
  cardHead: 'pt-[15px] px-[18px] flex items-start justify-between gap-2.5 mb-1 max-md:flex-wrap max-md:pt-[13px] max-md:px-3.5',
  cardTitle: 'text-[13px] font-bold text-ink',
  cardSub: 'mt-0.5 text-[11px] text-ink-3',
  cardBody: 'pt-2.5 px-[18px] pb-[18px] max-md:px-3.5 max-md:pb-3.5',
  cardBodyGrid: 'pt-2 px-3 pb-3.5 max-md:pt-1.5 max-md:px-2 max-md:pb-2.5 max-md:overflow-x-auto',

  /** Estados */
  state: 'flex flex-col items-center justify-center gap-3 py-[70px] px-5 text-ink-3 text-[12px]',
  spinner: 'size-8 border-3 border-line border-t-unip rounded-full animate-spin-fast',
  warning: 'flex items-center justify-between gap-3 mb-3.5 py-2.5 px-3.5 rounded-[7px] text-[12px] border border-warn/30 bg-warn-bg text-warn max-md:flex-wrap',
  empty: 'py-[26px] px-[18px] text-center text-ink-3 text-[12px]',

  /** Abas das páginas de listagem */
  tabs: 'flex gap-0.5 px-3 border-b border-line overflow-x-auto max-md:px-1.5 max-md:[scrollbar-width:none]',
  tab: 'shrink-0 py-2.5 px-3.5 border-b-2 border-transparent bg-transparent text-ink-2 font-[inherit] text-[12px] font-medium cursor-pointer hover:text-ink aria-pressed:border-unip aria-pressed:text-unip aria-pressed:font-semibold max-md:py-[11px] max-md:px-3',

  /** Formulário em painel lateral: cabeçalho, corpo rolável e rodapé fixo */
  aside: 'flex flex-col min-h-full bg-card',
  asideBody: 'flex-1 min-w-0 px-6 pt-5 pb-6 flex flex-col gap-4 max-md:px-4',
  asideFooter: 'grow-0! sticky bottom-0 z-[5] flex flex-wrap items-center justify-end gap-2 px-6 py-3 border-t border-line bg-soft max-md:px-4',
  fieldError: 'mt-1 text-[11px] text-bad',
  fieldHint: 'mt-1 text-[11px] text-ink-3',
  fieldLabel: 'block mb-1 text-[11.5px] font-semibold text-ink-2',
  formError: 'py-2.5 px-3.5 rounded-[7px] text-[12px] border border-bad/30 bg-bad-bg text-bad',
  notice: 'mb-3.5 py-2.5 px-3.5 rounded-[7px] text-[12px] border border-ok/30 bg-teal-pale text-teal',
  toolbar: 'flex flex-wrap items-center justify-between gap-2.5 px-[18px] pt-[15px] pb-1 max-md:px-3.5',
  rowActions: 'flex items-center gap-1 px-1.5',
  rowAction: 'inline-grid place-items-center size-7 rounded-[6px] border border-transparent text-ink-2 bg-transparent cursor-pointer hover:border-line hover:text-unip disabled:opacity-40 disabled:cursor-default [&_svg]:size-[15px] [&_i]:text-[15px] [&_i]:leading-none focus-visible:outline-2 focus-visible:outline-[#0073ea]',

  /** Células das tabelas (grid-table) */
  cellMedia: 'flex flex-1 items-center gap-2.5 min-w-0 px-2 text-left',
  cellAvatar: 'size-8 rounded-full shrink-0 grid place-items-center bg-unip-light text-unip text-[11.5px] font-bold tracking-[.02em]',
  cellStack: 'flex flex-col justify-center items-start min-w-0 leading-[1.25] text-left [&_strong]:text-[12px] [&_strong]:font-semibold [&_strong]:text-ink [&_strong]:truncate [&_small]:text-ink-3 [&_small]:text-[10.5px] [&_small]:truncate',
  cellPad: 'inline-block px-2',
  cellTags: 'flex items-center gap-1 min-w-0 px-2',
  cellMore: 'text-[10.5px] font-semibold text-ink-3',
  cellMuted: 'text-ink-3',
  /** Barra de rolagem fina, discreta (listas laterais). */
  thinScroll: '[scrollbar-width:thin] [scrollbar-color:var(--color-line)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-line [&::-webkit-scrollbar-track]:bg-transparent',
  /**
   * No elemento que envolve o grid-table (o componente controla o próprio `class` e descartaria classes postas nele): linha de 48px (pixel inteiro com zoom de 125% e 150% do Windows; com meio pixel a borda
   * de uma linha sim, outra não, some) e "Abrir" sempre visível em tela de toque, que não tem hover.
   * O `!` é necessário: o CSS da biblioteca não tem camada e ganharia das utilidades do Tailwind (que ficam em @layer).
   */
  gridMedia: '[&_.ngt-root]:[--ngt-row-height:48px]! [@media(hover:none)]:[&_.nifty-flex-open]:flex! [@media(hover:none)]:[&_.nifty-flex-open]:flex-col! [@media(hover:none)]:[&_.nifty-flex-open]:self-stretch! [@media(hover:none)]:[&_.nifty-flex-open]:justify-center!',
} as const;

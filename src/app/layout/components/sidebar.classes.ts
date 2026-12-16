/**
 * Classes Tailwind do menu lateral, montadas a partir do estado (aberto, recolhido, celular, ativo, nível).
 * O visual repete o menu do mkt-pos: texto claro sobre o azul da marca, grupos que abrem e fecham, submenus com linha
 * pontilhada e traço no item atual, contadores e o menu do usuário no rodapé.
 */
export interface SidebarState {
  /** Recolhido: só ícones, 60px. */
  mini: boolean;
  /** Celular: menu fora da tela, aberto pelo ☰. */
  offcanvas: boolean;
  /** Aberto no celular. */
  shown: boolean;
  /** Aberto por cima do conteúdo (celular ou tablet). */
  overlay: boolean;
}

export interface ItemState {
  level: number;
  on: boolean;
  open: boolean;
  /** Agrupador (tem submenu). */
  group: boolean;
  /** Dentro do submenu flutuante do modo recolhido. */
  flyout: boolean;
  warn?: boolean;
}

/** Dica com o nome do item ao passar o mouse no modo recolhido, com a setinha apontando para o ícone. */
const TIP = [
  'after:content-[attr(data-tip)] after:absolute after:left-[calc(100%+10px)] after:top-1/2 after:-translate-y-1/2 after:bg-tip after:text-white after:text-[11.5px] after:font-medium after:py-[5px] after:px-2.5 after:rounded-[6px] after:whitespace-nowrap after:pointer-events-none after:opacity-0 after:[transition:opacity_.15s] after:z-200 after:shadow-[0_4px_12px_rgba(0,0,0,.2)] hover:after:opacity-100',
  'before:content-[""] before:absolute before:left-[calc(100%+4px)] before:top-1/2 before:-translate-y-1/2 before:border-[5px] before:border-transparent before:border-r-tip before:pointer-events-none before:opacity-0 before:[transition:opacity_.15s] before:z-200 hover:before:opacity-100',
].join(' ');

/** Base do item (sem cor: cada estado define a sua, para não haver duas utilidades de cor disputando). */
const ITEM = 'flex items-center relative border-0 bg-transparent font-[inherit] font-medium text-left no-underline select-none whitespace-nowrap cursor-pointer [transition:background_.15s,color_.15s] hover:bg-white/7 hover:text-white/90 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white/55';
const IDLE = 'text-white/58';

export function sidebarClasses(s: SidebarState) {
  const top = (level: number, flyout: boolean) => s.mini && level === 0 && !flyout;
  return {
    aside: [
      'fixed inset-y-0 left-0 z-100 bg-bar dark:border-r dark:border-line flex flex-col motion-reduce:transition-none!',
      s.offcanvas
        ? `w-[min(280px,86vw)] overflow-hidden ${s.shown ? 'visible [transition:transform_.3s_var(--ease-nav),box-shadow_.3s,visibility_0s_0s]' : '-translate-x-full invisible [transition:transform_.3s_var(--ease-nav),box-shadow_.3s,visibility_0s_.3s]'}`
        : `[transition:width_.22s_var(--ease-nav),box-shadow_.3s] ${s.mini ? 'w-15 overflow-visible' : 'w-58 overflow-hidden'}`,
      s.overlay ? 'shadow-[8px_0_24px_rgba(0,0,0,.18)]' : '',
    ].join(' '),

    logo: `flex items-center min-h-15 shrink-0 border-b border-white/9 ${s.mini ? 'gap-0 pt-3.5 pb-3 px-px justify-between' : 'gap-2.5 pt-4 px-3.5 pb-3'}`,
    logoMark: 'size-8 rounded-[8px] bg-teal flex items-center justify-center text-[13px] font-extrabold text-white shrink-0',
    logoText: `flex items-center gap-2 min-w-0 overflow-hidden [transition:opacity_.2s,width_.22s] ${s.mini ? 'opacity-0 w-0 flex-[0_0_0]' : 'flex-1'}`,
    logoName: 'text-white/80 text-[13px] font-bold whitespace-nowrap',
    logoSub: `bg-white/12 text-white/65 text-[9px] font-semibold py-0.5 px-[7px] rounded-full uppercase tracking-[.06em] whitespace-nowrap shrink-0 ${s.mini ? 'w-0 overflow-hidden p-0' : ''}`,
    toggle: 'size-[26px] rounded-[6px] flex items-center justify-center shrink-0 cursor-pointer border-none bg-white/10 text-white/60 ml-auto [transition:background_.15s] hover:bg-white/20 hover:text-white',
    toggleIcon: `size-3.5 [transition:transform_.22s] ${s.mini ? 'rotate-180' : ''}`,

    searchMini: `${ITEM} ${IDLE} gap-0 justify-center w-[calc(100%-16px)] mx-2 mt-2 mb-0.5 py-2.5 px-0 rounded-[7px] text-[12.5px] shrink-0 ${TIP}`,
    search: 'relative mt-2.5 mx-2 mb-0.5 min-h-[34px] shrink-0 flex items-center border border-white/14 rounded-[7px] bg-white/7 text-white/80 [transition:border-color_.15s,background_.15s] focus-within:border-white/40 focus-within:bg-white/10',
    searchIcon: 'absolute left-[9px] size-[15px] text-white/55 pointer-events-none',
    searchInput: 'w-full min-w-0 py-2 pr-7 pl-[30px] border-0 outline-0 bg-transparent text-white font-[inherit] text-[12px] placeholder:text-white/48 [&::-webkit-search-cancel-button]:hidden',
    searchClear: 'absolute right-1 size-6 p-0 border-0 bg-transparent text-white/65 text-[17px] leading-none cursor-pointer hover:text-white',
    searchHint: 'absolute right-1.5 py-px px-[5px] border border-white/20 rounded-[4px] bg-white/6 text-white/55 font-[inherit] text-[10px] leading-4 pointer-events-none',

    nav: `flex-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${s.mini ? 'p-2 overflow-visible' : 'p-2 overflow-y-auto overflow-x-hidden'}`,
    empty: 'py-5 px-2.5 text-white/62 text-[12px] text-center',
    group: 'mb-3',
    /** Título do grupo: abre e fecha o grupo; no recolhido some. */
    label: `group/label w-full flex items-center gap-1.5 border-0 bg-transparent font-[inherit] text-[9px] font-semibold uppercase tracking-[.1em] text-left text-white/32 whitespace-nowrap overflow-hidden rounded-[5px] [transition:opacity_.2s,height_.22s,padding_.22s,color_.15s] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white/55 ${s.mini ? 'opacity-0 h-0 p-0' : 'pt-1 px-2.5 pb-1.5 cursor-pointer enabled:hover:text-white/70 disabled:cursor-default'}`,
    labelArrow: (closed: boolean) => `size-2.5 shrink-0 [transition:transform_.2s,opacity_.15s] group-disabled/label:hidden group-hover/label:opacity-80 ${closed ? 'opacity-80 -rotate-90' : 'opacity-0'}`,
    labelDot: 'inline-block size-[5px] ml-1.5 rounded-full bg-teal align-[1px]',
    /** Itens do grupo, animados pela altura. */
    groupItems: (open: boolean) => `grid [transition:grid-template-rows_.22s_ease] ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`,
    groupItemsInner: s.mini ? 'min-h-0' : 'min-h-0 overflow-hidden',

    item: (i: ItemState) => {
      if (top(i.level, i.flyout)) {
        // recolhido: quadrado com o ícone, sem texto; o agrupador abre o submenu ao lado e dispensa a dica
        return [ITEM, 'gap-0 justify-center w-full py-2.5 px-0 rounded-[7px] text-[12.5px]', i.group ? '' : TIP, i.on ? 'text-white bg-white/13' : IDLE].join(' ');
      }
      if (i.level > 0) {
        // filho: sem ícone; o da tela atual leva um traço sobre a linha pontilhada, sem fundo
        return [ITEM, 'w-full gap-[9px] rounded-[7px] text-[12px]', i.flyout ? 'py-[7px] px-2.5' : s.offcanvas ? 'py-[7px] pr-2.5 pl-[37px]' : 'py-[7px] pr-2.5 pl-[35px]',
          i.on && !i.group
            ? 'text-white font-semibold before:content-[""] before:absolute before:left-[17px] before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-[2px] before:bg-teal'
            : i.on ? 'text-white' : IDLE].join(' ');
      }
      return [ITEM, 'w-full gap-[9px] rounded-[7px] text-[12.5px]', s.offcanvas ? 'py-[11px] px-2.5 text-[13.5px]' : 'py-2 px-2.5', i.on ? `text-white ${i.group ? '' : 'bg-white/13'}` : IDLE].join(' ');
    },
    icon: (level: number, flyout = false) => `shrink-0 inline-flex items-center justify-center ${top(level, flyout) ? 'size-[18px] text-[18px]' : 'size-4 text-[15px]'}`,
    text: (level: number, flyout = false) => `min-w-0 overflow-hidden text-ellipsis whitespace-nowrap [transition:opacity_.15s,width_.22s,margin_.22s] ${top(level, flyout) ? 'opacity-0 w-0 flex-[0_0_0] m-0' : 'flex-1'}`,
    caret: (i: ItemState) => `shrink-0 [transition:transform_.2s] ${top(i.level, i.flyout) ? 'hidden' : 'size-3.5 opacity-55'} ${i.open ? 'rotate-180' : ''}`,
    /** Contador; no recolhido vira um recorte no canto do ícone, com anel na cor da barra. */
    badge: (i: Pick<ItemState, 'level' | 'flyout' | 'warn'>) => top(i.level, i.flyout)
      ? `absolute -top-1 -right-[3px] z-1 min-w-4 h-[15px] px-1 box-border inline-flex items-center justify-center rounded-md text-[9px] font-bold leading-none tabular-nums shadow-[0_0_0_2.5px_var(--color-bar)] ${i.warn ? 'bg-[#f59e0b] text-[#1a202c]' : 'bg-white text-bar'}`
      : `min-w-5 h-[18px] px-1.5 rounded-md shrink-0 inline-flex items-center justify-center text-[10px] leading-none ${i.warn ? 'bg-[#f59e0b] text-[#1a202c] font-bold' : 'bg-white/12 text-white/85 font-semibold'}`,

    /** Submenu em sanfona, animado pela altura, com a linha pontilhada à esquerda dos filhos. */
    sub: (open: boolean) => `grid [transition:grid-template-rows_.22s_ease] ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`,
    subInner: (open: boolean, flyout = false) => `relative min-h-0 overflow-hidden ${open ? 'pt-px pb-[3px]' : ''} ${flyout ? '' : 'before:content-[""] before:absolute before:left-[18px] before:top-[3px] before:bottom-[3px] before:border-l before:border-dashed before:border-white/28'}`,

    flyout: 'fixed z-210 w-[230px] max-h-[calc(100vh-16px)] overflow-y-auto p-1.5 bg-bar dark:border dark:border-line rounded-[9px] shadow-[0_10px_28px_rgba(0,0,0,.25)] animate-flyout-in',
    flyoutArrow: 'absolute -left-[5px] top-[15px] size-2.5 bg-bar rotate-45',
    flyoutTitle: 'flex items-center justify-between gap-2 pt-[7px] px-2.5 pb-2 mb-1 border-b border-white/10 text-white text-[12px] font-bold',

    user: `flex shrink-0 items-center border-t border-white/9 ${s.mini ? 'flex-col justify-center pt-2.5 px-0 pb-3.5 gap-1.5' : 'gap-1.5 pt-2.5 px-2 pb-3.5'}`,
    userLink: `flex items-center gap-2.5 min-w-0 p-1 rounded-[8px] no-underline [transition:background_.15s] hover:bg-white/5 ${s.mini ? 'justify-center' : 'flex-1'}`,
    avatar: 'size-[34px] rounded-full bg-teal flex items-center justify-center text-[12px] font-bold text-white shrink-0',
    userInfo: s.mini ? 'hidden' : 'flex-1 min-w-0 overflow-hidden',
    userName: 'text-[12.5px] font-semibold text-white truncate',
    userRole: 'text-[10.5px] text-white/45 mt-px truncate',
    more: 'size-[30px] border-0 rounded-[7px] shrink-0 grid place-items-center relative bg-transparent text-white/50 cursor-pointer [transition:background_.15s,color_.15s] hover:bg-white/10 hover:text-white aria-expanded:bg-white/10 aria-expanded:text-white [&_svg]:size-4',

    /** Menu do usuário (rodapé): fora do aside, que corta o que passa da largura. */
    pop: 'fixed z-220 w-60 p-1.5 border border-line rounded-[10px] bg-card shadow-[0_12px_32px_rgba(15,23,42,.22)] animate-flyout-in',
    popHead: 'grid gap-px pt-2 px-2.5 pb-2.5 mb-1 border-b border-line [&_strong]:text-ink [&_strong]:text-[12.5px] [&_small]:text-ink-3 [&_small]:text-[11px]',
    popItem: 'w-full flex items-center gap-[9px] py-[7px] px-2.5 border-0 rounded-[7px] bg-transparent text-ink font-[inherit] text-[12.5px] text-left no-underline cursor-pointer hover:bg-page focus-visible:bg-page focus-visible:outline-none [&_svg]:size-[15px] [&_svg]:shrink-0 [&_svg]:text-ink-3 [&_kbd]:ml-auto [&_kbd]:px-[5px] [&_kbd]:border [&_kbd]:border-line [&_kbd]:rounded-[4px] [&_kbd]:bg-page [&_kbd]:text-ink-3 [&_kbd]:font-[inherit] [&_kbd]:text-[10px]',
    popExit: 'text-bad [&_svg]:text-bad',
    popSep: 'h-px my-1 bg-line',
  };
}

export type SidebarClasses = ReturnType<typeof sidebarClasses>;

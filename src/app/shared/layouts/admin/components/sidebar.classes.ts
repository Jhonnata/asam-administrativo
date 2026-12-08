/**
 * Classes Tailwind do menu lateral, montadas a partir do estado (aberto, recolhido, celular, ativo, nível).
 * O texto do menu é branco sobre o azul da marca; as transparências (text-white/68…) repetem o visual do dashprocess.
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

/** Dica com o nome do item ao passar o mouse no modo recolhido. */
const TIP = 'after:content-[attr(data-tip)] after:absolute after:left-[calc(100%+10px)] after:top-1/2 after:-translate-y-1/2 after:bg-tip after:text-white after:text-[11.5px] after:font-medium after:py-[5px] after:px-2.5 after:rounded-[6px] after:whitespace-nowrap after:pointer-events-none after:opacity-0 after:[transition:opacity_.15s] after:z-200 after:shadow-[0_4px_12px_rgba(0,0,0,.2)] hover:after:opacity-100';

/** Base do item (sem cor: cada estado define a sua, para não haver duas utilidades de cor disputando). */
const ITEM = 'flex items-center relative border-0 font-[inherit] font-medium text-left no-underline select-none whitespace-nowrap cursor-pointer [transition:background_.15s,color_.15s] hover:bg-white/7 hover:text-white/95';
const IDLE = 'text-white/68';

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

    logo: `flex items-center min-h-15 shrink-0 border-b border-white/9 ${s.mini ? 'gap-0 pt-3.5 pb-3 px-0 justify-center relative' : 'gap-2.5 pt-4 px-3.5 pb-3'}`,
    logoMark: 'size-8 rounded-[8px] bg-teal flex items-center justify-center text-[13px] font-extrabold text-white shrink-0',
    logoText: `flex flex-col min-w-0 overflow-hidden [transition:opacity_.2s,width_.22s] ${s.mini ? 'opacity-0 w-0 flex-[0_0_0]' : 'flex-1'}`,
    logoName: 'text-white/90 text-[13px] font-bold whitespace-nowrap tracking-[.02em]',
    logoSub: 'text-white/45 text-[9px] uppercase tracking-[.13em] whitespace-nowrap',
    toggle: s.mini
      ? 'absolute top-1/2 -right-3.5 -translate-y-1/2 z-5 size-7 m-0 rounded-[7px] flex items-center justify-center shrink-0 cursor-pointer bg-card text-bar border border-line shadow-[0_2px_6px_rgba(0,0,0,.15)] opacity-95 [transition:background_.15s,transform_.15s] hover:bg-[#e9eef4] hover:opacity-100'
      : 'size-[26px] rounded-[6px] flex items-center justify-center shrink-0 cursor-pointer border-none bg-white/10 text-white/60 ml-auto [transition:background_.15s] hover:bg-white/20 hover:text-white',
    toggleIcon: `transition-transform duration-[.22s] ${s.mini ? 'size-3 rotate-180' : 'size-3.5'}`,

    searchMini: `${ITEM} ${IDLE} gap-0 justify-center size-10 p-0 mx-auto mb-1 mt-2.5 rounded-[9px] text-[12.5px] shrink-0 ${TIP}`,
    search: 'relative mt-2.5 mx-2 mb-0.5 shrink-0',
    searchIcon: 'absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-white/45 pointer-events-none',
    searchInput: 'w-full h-8 pr-7 pl-[31px] border border-white/12 rounded-[8px] bg-white/7 text-white font-[inherit] text-[12px] outline-none [transition:background_.15s,border-color_.15s] placeholder:text-white/45 focus:bg-white/12 focus:border-white/30 [&::-webkit-search-cancel-button]:hidden',
    searchClear: 'absolute right-[5px] top-1/2 -translate-y-1/2 size-[22px] border-0 rounded-[5px] bg-transparent text-white/60 text-[16px] leading-none cursor-pointer hover:bg-white/12 hover:text-white',

    nav: `flex-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${s.mini ? 'py-2.5 px-0 overflow-visible' : 'p-2 overflow-y-auto overflow-x-hidden'}`,
    empty: 'my-1.5 mx-2.5 text-white/55 text-[11.5px] leading-normal',
    /** Grupos: no recolhido não há título, só uma linha curta entre eles. */
    group: (first: boolean) => s.mini
      ? (first ? '' : 'mt-1.5 pt-2.5 bg-[linear-gradient(rgba(255,255,255,.12),rgba(255,255,255,.12))] bg-[length:28px_1px] bg-top bg-no-repeat')
      : 'mb-4',
    label: `text-[9px] font-semibold uppercase tracking-[.1em] text-white/38 whitespace-nowrap overflow-hidden [transition:opacity_.2s,height_.22s,padding_.22s] ${s.mini ? 'opacity-0 h-0 p-0' : 'pt-1 px-2.5 pb-1.5'}`,

    item: (i: ItemState) => {
      if (top(i.level, i.flyout)) {
        // recolhido: quadrado de 40px com o ícone; o ativo ganha fundo e um marcador na borda do menu
        return [ITEM, 'gap-0 justify-center size-10 p-0 mx-auto mb-1 rounded-[9px] text-[12.5px]', i.group ? '' : TIP,
          i.on ? 'text-white bg-white/16 before:content-[""] before:absolute before:-left-2.5 before:top-1/2 before:-translate-y-1/2 before:w-[3px] before:h-[22px] before:rounded-r-[3px] before:bg-teal' : IDLE].join(' ');
      }
      const sub = i.level > 0;
      const size = s.offcanvas
        ? (sub ? 'py-[9px] px-3 text-[13px]' : 'py-[11px] px-3 text-[13.5px]')
        : sub
          ? `py-1.5 pr-2.5 text-[12px] ${i.flyout ? 'pl-[calc(10px+(var(--lvl,1)-1)*14px)]' : 'pl-[calc(12px+var(--lvl,1)*14px)]'}`
          : 'py-2 px-2.5 text-[12.5px]';
      return [ITEM, 'w-full gap-[9px] rounded-[7px]', size, i.on ? `text-white ${i.group ? '' : 'bg-white/14'}` : IDLE].join(' ');
    },
    icon: (level: number, flyout = false) => `shrink-0 inline-flex items-center justify-center ${top(level, flyout) ? 'size-[18px] text-[18px]' : 'size-4 text-[15px]'}`,
    dot: (on: boolean) => `size-[5px] rounded-full bg-current shrink-0 mx-[3px] ${on ? 'opacity-100' : 'opacity-55'}`,
    text: (level: number, flyout = false) => `min-w-0 overflow-hidden text-ellipsis whitespace-nowrap [transition:opacity_.15s,width_.22s,margin_.22s] ${top(level, flyout) ? 'opacity-0 w-0 flex-[0_0_0] m-0' : 'flex-1'}`,
    caret: (i: ItemState) => `shrink-0 [transition:transform_.2s_var(--ease-nav),opacity_.15s] ${top(i.level, i.flyout) ? 'opacity-0 w-0 h-3 flex-[0_0_0] m-0 overflow-hidden' : 'size-3 opacity-60'} ${i.open ? 'rotate-90' : ''}`,
    badge: (i: Pick<ItemState, 'level' | 'flyout' | 'warn'>) => top(i.level, i.flyout)
      ? `absolute -top-[5px] -right-[7px] min-w-[18px] h-4 px-1 inline-flex items-center justify-center text-[9px] font-bold leading-none border-2 border-bar box-content rounded-[10px] ${i.warn ? 'bg-[#f59e0b] text-[#1a202c]' : 'bg-teal text-white'}`
      : `min-w-5 h-[18px] px-1.5 rounded-[10px] inline-flex items-center justify-center text-[10px] font-bold ${i.warn ? 'bg-[#f59e0b] text-[#1a202c]' : 'bg-white/16 text-white'}`,

    /** Submenu em sanfona, animado pela altura. */
    sub: (open: boolean) => `grid [transition:grid-template-rows_.25s_var(--ease-nav)] ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`,
    subInner: (open: boolean) => `min-h-0 overflow-hidden ${open ? 'pt-0.5 pb-1' : ''}`,

    flyout: 'fixed z-210 w-[230px] max-h-[calc(100vh-16px)] overflow-y-auto p-1.5 bg-bar dark:border dark:border-line rounded-[9px] shadow-[0_10px_28px_rgba(0,0,0,.25)] animate-flyout-in',
    flyoutArrow: 'absolute -left-[5px] top-[15px] size-2.5 bg-bar rotate-45',
    flyoutTitle: 'flex items-center justify-between gap-2 pt-[7px] px-2.5 pb-2 mb-1 border-b border-white/10 text-white text-[12px] font-bold',

    user: `flex shrink-0 items-center border-t border-white/9 ${s.mini ? 'flex-col justify-center pt-2.5 px-0 pb-3.5 gap-1.5' : 'gap-2.5 pt-2.5 px-2 pb-3.5'}`,
    avatar: 'size-[34px] rounded-full bg-teal flex items-center justify-center text-[12px] font-bold text-white shrink-0',
    userInfo: s.mini ? 'hidden' : 'flex-1 min-w-0 overflow-hidden',
    userName: 'text-[12.5px] font-semibold text-white truncate',
    userRole: 'text-[10.5px] text-white/55 mt-px truncate',
    logout: `border-0 rounded-[6px] bg-transparent text-white/50 grid place-items-center shrink-0 cursor-pointer hover:bg-white/10 hover:text-white [&_svg]:size-4 ${s.offcanvas ? 'size-9' : 'size-7'}`,
  };
}

export type SidebarClasses = ReturnType<typeof sidebarClasses>;

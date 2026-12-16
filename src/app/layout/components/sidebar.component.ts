import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, DestroyRef, effect, ElementRef, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LayoutStore } from '../states/layout.store';
import { LayoutPreferencesStore } from '../states/layout-preferences.store';
import { NavCategory, NavNode } from '../layout.types';
import { sidebarClasses } from './sidebar.classes';

/** Texto comparável: minúsculo e sem acento. */
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Mantém o item que bate com o filtro (com todos os filhos) ou só os filhos que batem. */
function filterNode(node: NavNode, term: string): NavNode | null {
  if (normalize(node.title).includes(term)) return node;
  const children = node.children.map(child => filterNode(child, term)).filter((child): child is NavNode => child !== null);
  return children.length ? { ...node, children } : null;
}

/**
 * Menu lateral (mesmo comportamento do dashprocess):
 * - expandido: submenus em sanfona e o caminho da página atual aberto;
 * - recolhido: só ícones, com dica do nome; o submenu abre ao lado (passar o mouse ou clicar) e fecha ao clicar fora ou com Esc;
 * - títulos dos grupos abrem e fecham o grupo (preferência da conta); Ctrl+K leva à pesquisa; o "⋯" do rodapé abre o menu do usuário.
 */
@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, NgTemplateOutlet],
  templateUrl: './sidebar.component.html',
  host: { class: 'contents', '(document:click)': 'outside($event)', '(document:keydown.escape)': 'escape()', '(document:keydown)': 'shortcut($event)' },
})
export class SidebarComponent {
  readonly navigation = input.required<NavCategory[]>();
  readonly userName = input.required<string>();
  readonly roleName = input.required<string>();
  readonly initials = input.required<string>();
  readonly logout = output<void>();

  readonly layout = inject(LayoutStore);
  private readonly prefs = inject(LayoutPreferencesStore);
  readonly showProfile = computed(() => this.prefs.settings().showProfile);
  private readonly host = inject(ElementRef<HTMLElement>);
  private closeTimer: ReturnType<typeof setTimeout> | null = null;

  readonly mini = this.layout.mini;
  /** Classes Tailwind do menu para o estado atual (aberto, recolhido, celular). */
  readonly cls = computed(() => sidebarClasses({
    mini: this.mini(), offcanvas: this.layout.mobile(), shown: this.layout.mobile() && this.layout.open(), overlay: this.layout.overlay(),
  }));
  readonly topItems = computed(() => this.navigation().flatMap(category => category.items));

  /** Filtro do menu: casa pelo título, sem acento; a categoria também conta (ex.: "acompanhamento"). */
  readonly query = signal('');
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('search');
  /** Menu do usuário (rodapé), com a posição calculada pelo botão; `null` = fechado. */
  readonly userMenu = signal<{ left: number; bottom: number } | null>(null);
  /** Dica do atalho da pesquisa (Ctrl K; ⌘K no Mac). */
  readonly searchShortcut = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K';
  readonly filtering = computed(() => normalize(this.query()).length > 0);
  readonly filtered = computed<NavCategory[]>(() => {
    const term = normalize(this.query());
    if (!term) return this.navigation();
    return this.navigation()
      .map(category => normalize(category.category).includes(term)
        ? category
        : { ...category, items: category.items.map(item => filterNode(item, term)).filter((item): item is NavNode => item !== null) })
      .filter(category => category.items.length);
  });
  /** Item do primeiro nível cujo submenu está aberto ao lado (modo recolhido). */
  readonly flyoutNode = computed(() => {
    const open = this.layout.flyout();
    return open ? this.topItems().find(item => item.id === open.id) ?? null : null;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.cancelClose());
    effect(() => {
      const items = this.topItems();
      untracked(() => this.layout.register(items));
      this.layout.url();
      if (!this.mini()) untracked(() => this.layout.openActive(items));
    });
  }

  /** Com filtro, todos os agrupadores que sobraram ficam abertos para mostrar o que bateu. */
  isOpen(item: NavNode): boolean { return this.filtering() || this.layout.isOpen(item); }

  /** Grupo fechado pelo usuário some do menu expandido; na pesquisa e no menu recolhido, todos aparecem. */
  isGroupOpen(group: NavCategory): boolean { return this.filtering() || this.mini() || !this.layout.isGroupClosed(group.category); }

  /** Grupo fechado com a página atual dentro ganha um ponto no título. */
  hasCurrent(group: NavCategory): boolean { return group.items.some(item => this.layout.isActive(item) || this.layout.contains(item)); }

  /** Lupa do modo recolhido e Ctrl+K: mostra o menu e põe o cursor na pesquisa. */
  openSearch(): void {
    this.layout.showMenu();
    setTimeout(() => this.searchInput()?.nativeElement.focus(), 60);
  }

  /** Ctrl+K (⌘K no Mac) em qualquer tela leva à pesquisa do menu. */
  shortcut(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.openSearch();
    }
  }

  /** Abre acima do botão; no menu recolhido, ao lado dele. */
  toggleUserMenu(event: Event): void {
    event.stopPropagation();
    if (this.userMenu()) { this.userMenu.set(null); return; }
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.userMenu.set(this.mini()
      ? { left: rect.right + 10, bottom: Math.max(8, window.innerHeight - rect.bottom) }
      : { left: 8, bottom: window.innerHeight - rect.top + 6 });
  }

  toggleMini(): void {
    this.userMenu.set(null);
    this.layout.toggle();
  }

  clearSearch(event: Event): void {
    if (!this.query()) return;
    event.stopPropagation();
    this.query.set('');
  }

  /** Enter no filtro abre o primeiro link encontrado. */
  openFirst(): void {
    if (!this.filtering()) return;
    (this.host.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('aside nav a[href]')?.click();
  }

  /** Clique num agrupador: sanfona no modo expandido; no recolhido, abre o submenu ao lado. */
  toggle(item: NavNode, siblings: NavNode[], level: number, event: Event): void {
    event.stopPropagation();
    if (this.mini() && level === 0) {
      if (this.layout.flyout()?.id === item.id) this.closeFlyout();
      else this.showFlyout(item, event.currentTarget as HTMLElement);
      return;
    }
    this.layout.toggleNode(item, siblings);
  }

  hover(item: NavNode, level: number, event: Event): void {
    if (!this.mini() || level > 0) return;
    this.cancelClose();
    if (item.children.length) this.showFlyout(item, event.currentTarget as HTMLElement);
    else this.layout.setFlyout(null);
  }

  navigated(event: Event): void {
    event.stopPropagation();
    this.closeFlyout();
    this.userMenu.set(null);
    this.query.set('');
    if (this.layout.narrow()) this.layout.setOpen(false);
  }

  private showFlyout(item: NavNode, anchor: HTMLElement): void {
    this.cancelClose();
    const rect = anchor.getBoundingClientRect();
    const top = Math.max(8, Math.min(rect.top, window.innerHeight - 120));
    this.layout.setFlyout({ id: item.id, top, left: rect.right + 10 });
  }

  scheduleClose(): void {
    if (!this.mini()) return;
    this.cancelClose();
    this.closeTimer = setTimeout(() => this.closeFlyout(), 250);
  }

  cancelClose(): void {
    if (this.closeTimer) clearTimeout(this.closeTimer);
    this.closeTimer = null;
  }

  /** Esc fecha o submenu ao lado ou, no celular/tablet, o menu aberto por cima do conteúdo. */
  escape(): void {
    if (this.userMenu()) this.userMenu.set(null);
    else if (this.layout.flyout()) this.closeFlyout();
    else if (this.layout.overlay()) this.layout.setOpen(false);
  }

  closeFlyout(): void {
    this.cancelClose();
    this.layout.setFlyout(null);
  }

  outside(event: Event): void {
    const target = event.target as Node;
    const host = this.host.nativeElement as HTMLElement;
    if (this.layout.flyout() && !host.contains(target)) this.closeFlyout();
    if (this.userMenu() && !document.querySelector('[data-user-menu]')?.contains(target)) this.userMenu.set(null);
  }
}

import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { NavNode } from '../layout.types';
import { LayoutPreferencesStore } from './layout-preferences.store';

const NARROW = 900;
const MOBILE = 768;
const width = () => (typeof window === 'undefined' ? 1440 : window.innerWidth);

/**
 * Estado do menu lateral (mesmo comportamento do dashprocess):
 * - expandido: submenus em sanfona (abrir um fecha os irmãos) e o caminho da página atual aberto;
 * - recolhido: só ícones; o submenu abre ao lado do ícone;
 * - tablet (< 900px): recolhido por padrão, abre por cima do conteúdo;
 * - celular (< 768px): fora da tela, abre pelo ☰ por cima do conteúdo.
 */
@Injectable({ providedIn: 'root' })
export class LayoutStore {
  private readonly router = inject(Router);
  private readonly prefs = inject(LayoutPreferencesStore);
  /** Menu recolhido no desktop: vem das preferências de layout. */
  private readonly pageMini = signal(false);
  private readonly preferMini = computed(() => this.pageMini() || this.prefs.settings().navMode === 'mini');
  /** Telas largas (agenda) pedem o menu recolhido enquanto estão abertas; a preferência salva não muda. Devolve a função que desfaz. */
  holdMini(): () => void {
    this.pageMini.set(true);
    return () => this.pageMini.set(false);
  }

  readonly narrow = signal(width() < NARROW);
  readonly mobile = signal(width() < MOBILE);
  readonly open = signal(false);
  readonly url = signal(this.router.url);
  readonly expanded = signal<ReadonlySet<string>>(new Set());
  readonly flyout = signal<{ id: string; top: number; left: number } | null>(null);

  readonly display = computed<'maxi' | 'mini' | 'offcanvas'>(() => {
    if (this.mobile()) return this.open() ? 'maxi' : 'offcanvas';
    if (this.narrow()) return this.open() ? 'maxi' : 'mini';
    return this.preferMini() ? 'mini' : 'maxi';
  });
  readonly mini = computed(() => this.display() === 'mini');
  /** Menu aberto por cima do conteúdo (tablet ou celular). */
  readonly overlay = computed(() => this.narrow() && this.open());

  constructor() {
    const destroy = inject(DestroyRef);
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd), takeUntilDestroyed(destroy))
      .subscribe(() => {
        this.url.set(this.router.url);
        this.flyout.set(null);
        if (this.narrow()) this.open.set(false);
      });
    if (typeof window !== 'undefined') {
      const resize = () => {
        const narrow = width() < NARROW;
        const mobile = width() < MOBILE;
        if (narrow !== this.narrow() || mobile !== this.mobile()) {
          this.narrow.set(narrow);
          this.mobile.set(mobile);
          this.open.set(false);
        }
      };
      window.addEventListener('resize', resize);
      destroy.onDestroy(() => window.removeEventListener('resize', resize));
    }
  }

  toggle(): void {
    this.flyout.set(null);
    if (this.narrow()) {
      this.open.update(open => !open);
      return;
    }
    if (this.pageMini()) {
      this.pageMini.set(false);
      this.prefs.update({ navMode: 'maxi' });
      return;
    }
    const mini = !this.preferMini();
    if (mini) this.expanded.set(new Set());
    this.prefs.update({ navMode: mini ? 'mini' : 'maxi' });
  }

  setOpen(open: boolean): void { this.open.set(open); }

  /** Mostra o menu inteiro (gaveta aberta ou menu expandido), sem recolher se já estiver à mostra: usado pela pesquisa. */
  showMenu(): void {
    if (this.narrow()) this.open.set(true);
    else if (this.mini()) this.toggle();
  }

  /** Grupo do menu (categoria) fechado pelo usuário; a preferência vai para a conta. */
  isGroupClosed(category: string): boolean { return this.prefs.settings().closedGroups.includes(category); }

  toggleGroup(category: string): void {
    const closed = this.prefs.settings().closedGroups;
    this.prefs.update({ closedGroups: closed.includes(category) ? closed.filter(item => item !== category) : [...closed, category] });
  }
  setFlyout(flyout: { id: string; top: number; left: number } | null): void { this.flyout.set(flyout); }

  isOpen(node: NavNode): boolean { return this.expanded().has(node.id); }

  toggleNode(node: NavNode, siblings: NavNode[]): void {
    const next = new Set(this.expanded());
    if (next.has(node.id)) {
      for (const id of ids(node)) next.delete(id);
    } else {
      for (const sibling of siblings) if (sibling !== node) for (const id of ids(sibling)) next.delete(id);
      next.add(node.id);
    }
    this.expanded.set(next);
  }

  /** Abre os agrupadores que contêm a página atual. */
  openActive(items: NavNode[]): void {
    if (this.mini()) return;
    const trail = (nodes: NavNode[]): string[] => {
      for (const node of nodes) {
        if (node.children.length && this.contains(node)) return [node.id, ...trail(node.children)];
      }
      return [];
    };
    const path = trail(items);
    if (path.length) this.expanded.update(current => new Set([...current, ...path]));
  }

  /** Rotas de todos os itens do menu: o item marcado é o de rota mais específica que casa com a URL. */
  private readonly routes = signal<string[]>([]);

  register(items: NavNode[]): void {
    const walk = (nodes: NavNode[]): string[] => nodes.flatMap(node => [...(node.route ? [node.route] : []), ...walk(node.children)]);
    this.routes.set(walk(items));
  }

  isActive(node: NavNode): boolean {
    if (!node.route) return false;
    const { path, query } = this.parts();
    const matches = (route: string) => path === route || path.startsWith(route + '/');
    // páginas filhas (ex.: /aprendizes/123) mantêm o item da lista marcado, se nenhum item tiver rota mais específica
    if (!matches(node.route)) return false;
    if (this.routes().some(route => route.length > node.route!.length && matches(route))) return false;
    if (node.queryParams && Object.entries(node.queryParams).some(([key, value]) => (query[key] ?? '') !== value)) return false;
    return true;
  }

  contains(node: NavNode): boolean {
    const walk = (items: NavNode[]): boolean => items.some(item => this.isActive(item) || walk(item.children));
    return walk(node.children);
  }

  private parts(): { path: string; query: Record<string, string> } {
    const tree = this.router.parseUrl(this.url());
    const path = '/' + (tree.root.children['primary']?.segments.map(segment => segment.path).join('/') ?? '');
    return { path, query: tree.queryParams as Record<string, string> };
  }
}

function ids(node: NavNode): string[] {
  return [node.id, ...node.children.flatMap(child => ids(child))];
}

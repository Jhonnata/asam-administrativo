import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AsideService, EAsideCustomSize, InputComponent, SafeHtmlPipe } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { AuthStore } from '../../../auth/states/auth.store';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { ROW_ICONS } from '../../../../shared/components/row-icons';
import { screenForItem } from '../../../../shared/layouts/admin/navigation';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { AccessModule, NavigationItem } from '../../access.models';
import { GroupOption, MenuItemFormComponent } from '../../components/menu-item-form/menu-item-form.component';

/** Linha da árvore: o item, sua profundidade e, nos links, a tela nova que ele abre. */
interface TreeRow { item: NavigationItem; depth: number; isGroup: boolean; children: number; route: string | null; screenTitle: string | null }

/**
 * Editor do menu (o "Permissão Módulo" do legado). Os itens vêm da tabela `nav`, compartilhada com o
 * sistema antigo; quem vê cada link é decidido pelo módulo ligado a ele, não mais por perfil ou usuário
 * (isso agora é a matriz de Permissões de usuários).
 */
@Component({
  selector: 'app-menu-page',
  standalone: true,
  imports: [SafeHtmlPipe, RouterLink, FormsModule, InputComponent],
  template: `
    @if (notice()) {<div [class]="ui.notice" role="status">{{ notice() }}</div>}
    @if (error()) {<div [class]="ui.warning" role="alert">{{ error() }}</div>}
    <section [class]="ui.card">
      <div [class]="ui.toolbar">
        <div class="flex items-center gap-2">
          <div class="inline-flex rounded-md border border-line overflow-hidden text-[12px]" role="group" aria-label="Situação">
            <button type="button" class="px-3 py-1.5" [class.bg-soft]="!deleted()" [class.font-semibold]="!deleted()" (click)="show(false)" data-testid="show-current">Menu atual</button>
            @if (can('delete')) {
              <button type="button" class="px-3 py-1.5 border-l border-line" [class.bg-soft]="deleted()" [class.font-semibold]="deleted()" (click)="show(true)" data-testid="show-deleted">Excluídos</button>
            }
          </div>
          <div class="w-64"><alg-input label="Buscar título, link ou módulo" mode="floating-label" size="sm" name="search" [ngModel]="term()" (ngModelChange)="term.set($event)" data-testid="menu-search" /></div>
        </div>
        @if (can('create') && !deleted()) {
          <button type="button" [class]="ui.btnPrimary" (click)="open(null, null)" data-testid="new"><span [innerHTML]="icons.plus | safeHtml"></span> Novo item</button>
        }
      </div>
      <div [class]="ui.cardBody + ' overflow-x-auto'">
        @if (loading()) {
          <div [class]="ui.state"><div [class]="ui.spinner"></div>Carregando o menu…</div>
        } @else if (!rows().length) {
          <div [class]="ui.state">{{ deleted() ? 'Nenhum item excluído.' : 'Nenhum item encontrado.' }}</div>
        } @else {
          <table class="w-full border-collapse text-[12px]" data-testid="menu-table">
            <thead>
              <tr class="text-ink-3 text-[10.5px] uppercase tracking-[.04em] text-left">
                <th class="font-semibold py-2 pr-3">Item</th><th class="font-semibold py-2 pr-3">Link</th>
                <th class="font-semibold py-2 pr-3">Quem vê</th><th class="font-semibold py-2 pr-3 w-16">Ordem</th>
                <th class="font-semibold py-2 pr-3 w-24">Situação</th><th class="w-28"></th>
              </tr>
            </thead>
            <tbody>
              @for (row of rows(); track row.item.id) {
                <tr class="border-t border-line hover:bg-soft" [attr.data-testid]="'menu-row-' + row.item.id">
                  <td class="py-2 pr-3">
                    <div class="flex items-center gap-2" [style.padding-left.px]="row.depth * 22">
                      @if (row.isGroup) {
                        <span [class]="tag('b')">Grupo</span>
                        <span class="font-semibold text-ink">{{ row.item.title }}</span>
                        <span class="text-[10.5px] text-ink-3">{{ row.children }} {{ row.children === 1 ? 'item' : 'itens' }}</span>
                      } @else {
                        <span class="text-ink">{{ row.item.title }}</span>
                      }
                    </div>
                  </td>
                  <td class="py-2 pr-3">
                    @if (row.item.link) {
                      <div class="font-mono text-[11px] text-ink-2">{{ row.item.link }}</div>
                      @if (row.route) {
                        <a class="text-[11px] text-unip hover:underline" [routerLink]="row.route">Tela nova: {{ row.screenTitle ?? row.route }}</a>
                      } @else {
                        <div class="text-[11px] text-ink-3">Ainda não migrado</div>
                      }
                    } @else {<span class="text-ink-3">—</span>}
                  </td>
                  <td class="py-2 pr-3">
                    @if (row.isGroup) {<span class="text-[11px] text-ink-3">Quem vê algum item</span>}
                    @else if (row.item.module_key) {<span [class]="tag('g')" [title]="'Quem tem ver em ' + row.item.module_key">{{ row.item.module_name }}</span>}
                    @else {<span [class]="tag('a')" title="Sem módulo, o link não aparece para ninguém">Sem módulo</span>}
                  </td>
                  <td class="py-2 pr-3 text-ink-3">{{ row.item.order ?? '—' }}</td>
                  <td class="py-2 pr-3">
                    @if (row.item.deleted_at) {<span [class]="tag('r')">Excluído</span>}
                    @else if (row.item.activated) {<span [class]="tag('g')">Ativo</span>}
                    @else {<span [class]="tag('n')">Inativo</span>}
                  </td>
                  <td class="py-2 text-right whitespace-nowrap">
                    @if (row.item.deleted_at) {
                      @if (can('delete')) {<button type="button" [class]="ui.rowAction" title="Restaurar" [attr.aria-label]="'Restaurar ' + row.item.title" (click)="restore(row.item)" [innerHTML]="icons.restore | safeHtml" [attr.data-testid]="'restore-' + row.item.id"></button>}
                    } @else {
                      @if (row.isGroup && can('create')) {<button type="button" [class]="ui.rowAction" title="Novo item neste grupo" [attr.aria-label]="'Novo item em ' + row.item.title" (click)="open(null, row.item.id)" [innerHTML]="icons.plus | safeHtml" [attr.data-testid]="'add-' + row.item.id"></button>}
                      @if (can('update')) {<button type="button" [class]="ui.rowAction" title="Editar" [attr.aria-label]="'Editar ' + row.item.title" (click)="open(row.item, null)" [innerHTML]="icons.edit | safeHtml" [attr.data-testid]="'edit-' + row.item.id"></button>}
                      @if (can('delete')) {<button type="button" [class]="ui.rowAction" title="Excluir" [attr.aria-label]="'Excluir ' + row.item.title" (click)="remove(row)" [innerHTML]="icons.remove | safeHtml" [attr.data-testid]="'remove-' + row.item.id"></button>}
                    }
                  </td>
                </tr>
              }
            </tbody>
            <tfoot>
              <tr class="border-t border-line text-[10.5px] text-ink-3">
                <td colspan="4" class="pt-2.5">{{ rows().length }} {{ rows().length === 1 ? 'item' : 'itens' }} · {{ withoutModule() }} link(s) sem módulo</td>
                <td colspan="2" class="pt-2.5 text-right">Copyright © 2026 ASAM</td>
              </tr>
            </tfoot>
          </table>
        }
      </div>
    </section>
  `,
})
export class MenuPageComponent {
  readonly ui = ui;
  readonly tag = tag;
  readonly icons = ROW_ICONS;

  private readonly api = inject(ApiResource);
  private readonly auth = inject(AuthStore);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);

  readonly items = signal<NavigationItem[]>([]);
  readonly modules = signal<AccessModule[]>([]);
  readonly deleted = signal(false);
  readonly term = signal('');
  readonly loading = signal(true);
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly can = (action: string) => this.auth.can()('access-control', action);

  /** A árvore achatada na ordem do menu; com busca, mostra o que casa e os grupos acima. */
  readonly rows = computed<TreeRow[]>(() => {
    const items = this.items();
    if (this.deleted()) return items.map(item => this.row(item, 0, items));
    const byParent = new Map<number, NavigationItem[]>();
    items.forEach(item => byParent.set(item.parent_id ?? 0, [...(byParent.get(item.parent_id ?? 0) ?? []), item]));
    const term = this.term().trim().toLowerCase();
    const matches = (item: NavigationItem): boolean =>
      !term || `${item.title} ${item.link ?? ''} ${item.module_name ?? ''}`.toLowerCase().includes(term)
      || (byParent.get(item.id) ?? []).some(matches);
    const rows: TreeRow[] = [];
    const walk = (parent: number, depth: number) => (byParent.get(parent) ?? []).filter(matches).forEach(item => {
      rows.push(this.row(item, depth, items));
      walk(item.id, depth + 1);
    });
    walk(0, 0);
    return rows;
  });

  readonly withoutModule = computed(() => this.rows().filter(row => !row.isGroup && !row.item.module_key).length);

  constructor() { void this.load(); }

  show(deleted: boolean): void {
    this.deleted.set(deleted);
    void this.load();
  }

  open(record: NavigationItem | null, parent: number | null): void {
    this.aside.open(MenuItemFormComponent, {
      inputs: { record, parent, groups: this.groupOptions(record), modules: this.modules() },
      outputs: { saved: () => { this.flash(record ? 'Item atualizado.' : 'Item criado.'); void this.load(); void this.auth.loadAccess(true); } },
      title: record ? `Editar item · ${record.title}` : 'Novo item do menu',
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `menu-item-${record?.id ?? 'new'}`,
    });
  }

  async remove(row: TreeRow): Promise<void> {
    const message = row.isGroup && row.children
      ? `O grupo "${row.item.title}" tem itens. Mova ou exclua os itens antes.`
      : `Excluir "${row.item.title}" do menu? Ele poderá ser restaurado depois.`;
    if (row.isGroup && row.children) { this.error.set(message); return; }
    if (!await this.confirm.ask({ title: 'Excluir item do menu', message, confirmLabel: 'Excluir', danger: true })) return;
    await this.run(() => this.api.remove('navigation-items', row.item.id), 'Item excluído.');
  }

  async restore(item: NavigationItem): Promise<void> {
    await this.run(() => this.api.restore('navigation-items', item.id), 'Item restaurado.');
  }

  private row(item: NavigationItem, depth: number, items: NavigationItem[]): TreeRow {
    const screen = item.link ? screenForItem(item.id, item.link) : undefined;
    return {
      item, depth,
      isGroup: !item.link,
      children: items.filter(other => other.parent_id === item.id).length,
      route: screen?.route ?? null,
      screenTitle: screen?.title ?? null,
    };
  }

  /** Grupos possíveis para o item: todos menos ele e os que estão dentro dele. */
  private groupOptions(record: NavigationItem | null): GroupOption[] {
    const items = this.items();
    const byId = new Map(items.map(item => [item.id, item]));
    const path = (item: NavigationItem): string => {
      const names = [item.title];
      for (let parent = item.parent_id, guard = 0; parent && guard < 20; guard++) {
        const next = byId.get(parent);
        if (!next) break;
        names.unshift(next.title);
        parent = next.parent_id;
      }
      return names.join(' › ');
    };
    const inside = (item: NavigationItem): boolean => {
      for (let current: NavigationItem | undefined = item, guard = 0; current && guard < 20; guard++) {
        if (current.id === record?.id) return true;
        current = current.parent_id ? byId.get(current.parent_id) : undefined;
      }
      return false;
    };
    return items
      .filter(item => !item.link && !inside(item))
      .map(item => ({ id: item.id, label: path(item) }))
      .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const [items, modules] = await Promise.all([
        this.api.get<NavigationItem[]>('navigation-items', this.deleted() ? { deleted: 1 } : {}),
        this.modules().length ? Promise.resolve(this.modules()) : this.api.get<AccessModule[]>('modules'),
      ]);
      this.items.set(items);
      this.modules.set(modules);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  private async run(action: () => Promise<unknown>, message: string): Promise<void> {
    this.error.set(null);
    try {
      await action();
      this.flash(message);
      await this.load();
      void this.auth.loadAccess(true);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  private flash(message: string): void {
    this.notice.set(message);
    setTimeout(() => { if (this.notice() === message) this.notice.set(null); }, 4000);
  }
}

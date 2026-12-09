import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { InputComponent, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { initials } from '../../../../core/format';
import { ApiUser, PermissionMap } from '../../../auth/models/auth.models';
import { AuthStore } from '../../../auth/states/auth.store';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { AccessAction, AccessModule } from '../../access.models';

interface Change { user_id: number; modules: PermissionMap; added: PermissionMap; removed: PermissionMap }
type ModuleFilter = 'all' | 'on' | 'off';

const count = (map: PermissionMap) => Object.values(map).reduce((total, actions) => total + actions.length, 0);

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

const USER_TYPES: Record<ApiUser['type'], string> = { employee: 'Funcionário', partner: 'Empresa', dev: 'Desenvolvedor' };

/**
 * Permissões por usuário (módulo `access-control`): para cada módulo, um switcher liga o acesso ("view")
 * e as demais ações aparecem como etiquetas que se ligam e desligam.
 * Regras da API refletidas na tela: só se dá ou tira o que se tem, ninguém mexe nas próprias
 * permissões e todo módulo com alguma ação precisa de "view" (marcada sozinha).
 */
@Component({
  selector: 'app-permissions-page',
  standalone: true,
  imports: [FormsModule, InputComponent, ToggleSwitchComponent],
  template: `
    @if (notice()) {<div [class]="ui.notice" role="status">{{ notice() }}</div>}
    @if (error()) {<div [class]="ui.warning" role="alert">{{ error() }}</div>}
    <div class="grid grid-cols-[300px_minmax(0,1fr)] items-start gap-4 max-lg:grid-cols-1">
      <section [class]="ui.card + ' lg:sticky lg:top-4'" aria-label="Usuários">
        <div [class]="ui.cardHead">
          <div><div [class]="ui.cardTitle">Usuários</div><div [class]="ui.cardSub">{{ users().length }} {{ users().length === 1 ? 'usuário ativo' : 'usuários ativos' }}</div></div>
        </div>
        <div class="px-3.5 pb-2">
          <alg-input label="Buscar por nome ou e-mail" mode="floating-label" size="sm" name="search" [ngModel]="search()" (ngModelChange)="search.set($event)" data-testid="user-search" />
        </div>
        <ul [class]="ui.thinScroll + ' m-0 max-h-[calc(100vh-270px)] list-none overflow-y-auto px-2 pb-3 max-lg:max-h-72'" role="listbox" aria-label="Usuários">
          @for (user of users(); track user.id) {
            <li>
              <button type="button" role="option" [attr.aria-selected]="user.id === selected()?.id" (click)="select(user)"
                      class="relative w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left cursor-pointer transition-colors hover:bg-soft aria-selected:bg-unip-light aria-selected:before:absolute aria-selected:before:left-0 aria-selected:before:inset-y-2 aria-selected:before:w-[3px] aria-selected:before:rounded-full aria-selected:before:bg-unip">
                <span [class]="ui.cellAvatar">{{ initials(user.name || user.email) }}</span>
                <span [class]="ui.cellStack"><strong>{{ user.name || '—' }}</strong><small>{{ user.email }}</small></span>
              </button>
            </li>
          } @empty {
            <li [class]="ui.empty">{{ loadingUsers() ? 'Carregando…' : 'Nenhum usuário encontrado.' }}</li>
          }
        </ul>
      </section>

      <section aria-label="Permissões" class="min-w-0">
        @if (selected(); as user) {
          <div [class]="ui.card + ' mb-4'">
            <div class="flex flex-wrap items-center gap-4 p-5 max-md:p-4">
              <span class="grid size-12 shrink-0 place-items-center rounded-xl bg-unip-light text-[15px] font-bold text-unip">{{ initials(user.name || user.email) }}</span>
              <div class="min-w-0 flex-1">
                <h2 class="m-0 truncate text-[15px] font-bold text-ink">{{ user.name || user.email }}</h2>
                <p class="m-0 mt-0.5 truncate text-[12px] text-ink-3">{{ user.email }} · {{ typeLabel(user.type) }}</p>
              </div>
              <div class="flex gap-2">
                <button type="button" [class]="ui.btnOutline" (click)="discard()" [disabled]="!pending() || saving()">Descartar</button>
                @if (canUpdate()) {
                  <button type="button" [class]="ui.btnPrimary" (click)="save()" [disabled]="!pending() || saving() || isSelf()" data-testid="save-permissions">{{ saving() ? 'Salvando…' : 'Salvar permissões' }}</button>
                }
              </div>
            </div>
            <div class="border-t border-line px-5 py-4 max-md:px-4" data-testid="permission-summary">
              <div class="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <div class="text-[13px] font-semibold text-ink">{{ summaryTitle() }}</div>
                  <div class="mt-0.5 text-[11.5px] text-ink-3">Acesso a {{ enabledModules() }} de {{ modules().length }} módulos · {{ total() }} {{ total() === 1 ? 'ação liberada' : 'ações liberadas' }}</div>
                </div>
                @if (pending()) {<span [class]="tag('a')">{{ pending() }} alteração(ões) por salvar</span>}
              </div>
              <div class="mt-3 h-2 overflow-hidden rounded-full bg-chip" role="progressbar" aria-label="Módulos liberados" [attr.aria-valuenow]="enabledModules()" aria-valuemin="0" [attr.aria-valuemax]="modules().length">
                <div class="h-full rounded-full bg-unip transition-[width] duration-300" [style.width.%]="coverage()"></div>
              </div>
            </div>
            @if (isSelf()) {<div [class]="ui.warning + ' mx-5 mb-4'">Você não pode alterar as próprias permissões.</div>}
          </div>

          <div [class]="ui.card">
            <div class="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 max-md:px-4">
              <div><div [class]="ui.cardTitle">Módulos</div><div [class]="ui.cardSub">Ligue o acesso e escolha o que a pessoa pode fazer em cada módulo</div></div>
              <div class="flex rounded-lg bg-chip p-0.5 text-[11.5px]" role="group" aria-label="Filtrar módulos">
                @for (option of filters; track option.id) {
                  <button type="button" class="rounded-md border-0 bg-transparent px-2.5 py-1 font-semibold text-ink-2 cursor-pointer aria-pressed:bg-card aria-pressed:text-ink aria-pressed:shadow-sm" [attr.aria-pressed]="filter() === option.id" (click)="filter.set(option.id)">{{ option.label }}</button>
                }
              </div>
            </div>
            @if (loadingMatrix()) {
              <div [class]="ui.state"><div [class]="ui.spinner"></div>Carregando permissões…</div>
            } @else {
              <ul class="m-0 list-none p-2 pt-3" data-testid="permission-matrix">
                @for (module of visibleModules(); track module.key) {
                  @let on = has(module.key, 'view');
                  @let state = moduleState(module);
                  <li class="flex items-start gap-3.5 rounded-xl px-3 py-3 transition-colors hover:bg-soft" [attr.data-module]="module.key">
                    <span class="grid size-10 shrink-0 place-items-center rounded-[10px]" [class]="on ? 'bg-unip-light text-unip' : 'bg-chip text-ink-3'" aria-hidden="true">
                      <svg class="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="iconFor(module.key)"/></svg>
                    </span>
                    <div class="min-w-0 flex-1">
                      <div class="flex flex-wrap items-center gap-2">
                        <strong class="text-[13px] text-ink">{{ module.name }}</strong>
                        <span [class]="tag(state.tone)">{{ state.label }}</span>
                      </div>
                      <div class="mt-0.5 text-[11.5px] text-ink-3">{{ module.description || module.key }}</div>
                      @if (extraActions(module).length) {
                        <div class="mt-2.5 flex flex-wrap gap-1.5">
                          @for (action of extraActions(module); track action.key) {
                            @let active = has(module.key, action.key);
                            <button type="button" [attr.aria-pressed]="active" [disabled]="!editable(module.key, action.key)" [title]="action.description ?? ''"
                                    [attr.aria-label]="module.name + ': ' + action.name" [attr.data-testid]="'perm-' + module.key + '-' + action.key"
                                    (click)="toggle(module, action.key, !active)"
                                    class="inline-flex items-center gap-1 rounded-full border border-line bg-card px-2.5 py-1 text-[11px] font-semibold text-ink-2 cursor-pointer transition-colors hover:border-unip/40 disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:border-unip aria-pressed:bg-unip aria-pressed:text-white">
                              @if (active) {<svg class="size-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3"><path d="M5 12l5 5L20 7"/></svg>}
                              {{ action.name }}
                            </button>
                          }
                        </div>
                      }
                    </div>
                    <alg-toggle-switch class="shrink-0 pt-1" label="Acesso" [checked]="on" [disabled]="!editable(module.key, 'view')" (changed)="toggle(module, 'view', $event)" [attr.data-testid]="'perm-' + module.key + '-view'" />
                  </li>
                } @empty {
                  <li [class]="ui.empty">Nenhum módulo neste filtro.</li>
                }
              </ul>
              <p class="m-0 border-t border-line px-5 py-3 text-[11px] text-ink-3">Itens apagados: ações que você não tem e, por isso, não pode conceder nem remover.</p>
            }
          </div>
        } @else {
          <div [class]="ui.card + ' grid min-h-[420px] place-items-center p-8 text-center'" data-testid="permissions-empty">
            <div class="max-w-sm">
              <span class="mx-auto grid size-16 place-items-center rounded-2xl bg-unip-light text-unip" aria-hidden="true">
                <svg class="size-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z"/><path d="M12 11a2 2 0 100-4 2 2 0 000 4zM8.5 15.5c.8-1.6 2-2.5 3.5-2.5s2.7.9 3.5 2.5"/></svg>
              </span>
              <h2 class="mt-4 mb-1 text-[15px] font-bold text-ink">Selecione um usuário</h2>
              <p class="m-0 text-[12.5px] leading-relaxed text-ink-3">Escolha alguém na lista ao lado para ver os módulos que a pessoa pode usar e ajustar o que ela pode fazer em cada um.</p>
            </div>
          </div>
        }
      </section>
    </div>
  `,
})
export class PermissionsPageComponent {
  readonly ui = ui;
  readonly tag = tag;
  readonly initials = initials;
  readonly filters: { id: ModuleFilter; label: string }[] = [
    { id: 'all', label: 'Todos' },
    { id: 'on', label: 'Com acesso' },
    { id: 'off', label: 'Sem acesso' },
  ];

  private readonly api = inject(ApiResource);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });

  readonly search = signal('');
  readonly users = signal<ApiUser[]>([]);
  readonly loadingUsers = signal(false);
  readonly selected = signal<ApiUser | null>(null);
  readonly modules = signal<AccessModule[]>([]);
  readonly actions = signal<AccessAction[]>([]);
  readonly original = signal<PermissionMap>({});
  readonly current = signal<PermissionMap>({});
  readonly loadingMatrix = signal(false);
  readonly saving = signal(false);
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly filter = signal<ModuleFilter>('all');

  readonly canUpdate = computed(() => this.auth.can()('access-control', 'update'));
  readonly isSelf = computed(() => this.selected()?.id === this.auth.user()?.id);
  readonly total = computed(() => count(this.current()));
  readonly enabledModules = computed(() => this.modules().filter(module => this.has(module.key, 'view')).length);
  readonly coverage = computed(() => this.modules().length ? Math.round(this.enabledModules() * 100 / this.modules().length) : 0);
  readonly summaryTitle = computed(() => {
    const enabled = this.enabledModules();
    if (!enabled) return 'Sem acesso a nenhum módulo';
    if (enabled === this.modules().length) return 'Acesso a todos os módulos';
    return `Usa ${enabled} ${enabled === 1 ? 'módulo' : 'módulos'} do sistema`;
  });
  readonly visibleModules = computed(() => {
    const filter = this.filter();
    return this.modules().filter(module => filter === 'all' || (filter === 'on') === this.has(module.key, 'view'));
  });
  /** Quantos pares módulo/ação mudaram em relação ao salvo. */
  readonly pending = computed(() => {
    const before = this.original();
    const after = this.current();
    let changes = 0;
    for (const module of new Set([...Object.keys(before), ...Object.keys(after)])) {
      const a = new Set(before[module] ?? []);
      const b = new Set(after[module] ?? []);
      for (const action of a) if (!b.has(action)) changes++;
      for (const action of b) if (!a.has(action)) changes++;
    }
    return changes;
  });

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    void this.loadCatalog();
    effect(() => {
      const term = this.search();
      untracked(() => {
        if (this.searchTimer) clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => void this.loadUsers(term), 250);
      });
    });
    // ?usuario=ID vindo da tela de usuários
    effect(() => {
      const id = Number(this.query().get('usuario'));
      if (id && id !== untracked(this.selected)?.id) untracked(() => void this.openUser(id));
    });
  }

  has(module: string, action: string): boolean { return (this.current()[module] ?? []).includes(action); }

  typeLabel(type: ApiUser['type']): string { return USER_TYPES[type] ?? type; }

  iconFor(key: string): string { return MODULE_ICONS.find(([pattern]) => pattern.test(key))?.[1] ?? DEFAULT_ICON; }

  /** Ações do módulo além de "view", na ordem do catálogo. */
  extraActions(module: AccessModule): AccessAction[] {
    return this.actions().filter(action => action.key !== 'view' && module.actions.includes(action.key));
  }

  moduleState(module: AccessModule): { label: string; tone: string } {
    const granted = (this.current()[module.key] ?? []).length;
    if (!granted) return { label: 'Sem acesso', tone: 'n' };
    if (granted >= module.actions.length) return { label: 'Completo', tone: 'g' };
    return { label: granted === 1 ? 'Só consulta' : 'Parcial', tone: 'b' };
  }

  /** Só se muda o que o próprio usuário tem, e nunca nas próprias permissões. */
  editable(module: string, action: string): boolean {
    return this.canUpdate() && !this.isSelf() && this.auth.can()(module, action);
  }

  toggle(module: AccessModule, action: string, checked: boolean): void {
    this.current.update(map => {
      let actions = new Set(map[module.key] ?? []);
      if (checked) {
        actions.add(action);
        actions.add('view');
      } else if (action === 'view') {
        actions = new Set();
      } else {
        actions.delete(action);
      }
      const next = { ...map };
      if (actions.size) next[module.key] = module.actions.filter(key => actions.has(key));
      else delete next[module.key];
      return next;
    });
  }

  select(user: ApiUser): void {
    void this.router.navigate([], { queryParams: { usuario: user.id }, replaceUrl: true });
  }

  discard(): void { this.current.set(structuredClone(this.original())); }

  async save(): Promise<void> {
    const user = this.selected();
    if (!user) return;
    this.saving.set(true);
    this.error.set(null);
    try {
      const result = await this.api.put<Change>(`users/${user.id}/permissions`, { permissions: this.current() });
      this.original.set(result.modules);
      this.current.set(structuredClone(result.modules));
      this.notice.set(`Permissões salvas: ${count(result.added)} concedida(s), ${count(result.removed)} removida(s).`);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  private async loadCatalog(): Promise<void> {
    try {
      const [modules, actions] = await Promise.all([
        this.api.get<AccessModule[]>('modules', { active: 1 }),
        this.api.get<AccessAction[]>('actions'),
      ]);
      const used = new Set(modules.flatMap(module => module.actions));
      this.modules.set(modules);
      this.actions.set(actions.filter(action => used.has(action.key)));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error, 'Não foi possível carregar os módulos.'));
    }
  }

  private async loadUsers(term: string): Promise<void> {
    this.loadingUsers.set(true);
    try {
      this.users.set(await this.api.get<ApiUser[]>('users', { per_page: 50, active: 1, ...(term.trim() ? { q: term.trim().slice(0, 100) } : {}) }));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loadingUsers.set(false);
    }
  }

  private async openUser(id: number): Promise<void> {
    this.loadingMatrix.set(true);
    this.notice.set(null);
    this.error.set(null);
    try {
      const [user, permissions] = await Promise.all([
        this.api.get<ApiUser>(`users/${id}`),
        this.api.get<{ user_id: number; modules: PermissionMap }>(`users/${id}/permissions`),
      ]);
      this.selected.set(user);
      this.original.set(permissions.modules);
      this.current.set(structuredClone(permissions.modules));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loadingMatrix.set(false);
    }
  }
}

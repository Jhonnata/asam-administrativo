import { Component, computed, inject, signal } from '@angular/core';
import { AsideService, EAsideCustomSize, SafeHtmlPipe } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { AuthStore } from '../../../auth/states/auth.store';
import { ROW_ICONS } from '../../../../shared/components/row-icons';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { AccessAction, AccessModule } from '../../access.models';
import { ActionFormComponent } from '../../components/action-form/action-form.component';
import { ModuleFormComponent } from '../../components/module-form/module-form.component';

/** Catálogo do controle de acesso: módulos (com suas ações) e ações. Não há exclusão, só desativar. */
@Component({
  selector: 'app-modules-page',
  standalone: true,
  imports: [SafeHtmlPipe],
  template: `
    @if (notice()) {<div [class]="ui.notice" role="status">{{ notice() }}</div>}
    @if (error()) {<div [class]="ui.warning" role="alert">{{ error() }}</div>}
    <section [class]="ui.card">
      <div [class]="ui.toolbar">
        <div><div [class]="ui.cardTitle">Módulos</div><div [class]="ui.cardSub">{{ modules().length }} módulos · {{ inactive() }} inativo(s)</div></div>
        @if (can('create')) {
          <div class="flex gap-2">
            <button type="button" [class]="ui.btnOutline" (click)="newAction()">Nova ação</button>
            <button type="button" [class]="ui.btnPrimary" (click)="open(null)" data-testid="new"><span [innerHTML]="icons.plus | safeHtml"></span> Novo módulo</button>
          </div>
        }
      </div>
      <div [class]="ui.cardBody + ' overflow-x-auto'">
        @if (loading()) {
          <div [class]="ui.state"><div [class]="ui.spinner"></div>Carregando módulos…</div>
        } @else {
          <table class="w-full border-collapse text-[12px]" data-testid="modules-table">
            <thead>
              <tr class="text-ink-3 text-[10.5px] uppercase tracking-[.04em] text-left">
                <th class="font-semibold py-2 pr-3 w-14">Ordem</th><th class="font-semibold py-2 pr-3">Módulo</th>
                <th class="font-semibold py-2 pr-3">Ações</th><th class="font-semibold py-2 pr-3 w-24">Situação</th><th class="w-16"></th>
              </tr>
            </thead>
            <tbody>
              @for (module of modules(); track module.key) {
                <tr class="border-t border-line hover:bg-soft">
                  <td class="py-2 pr-3 text-ink-3">{{ module.sort_order }}</td>
                  <td class="py-2 pr-3">
                    <div class="font-semibold text-ink">{{ module.name }} <span class="font-normal text-[10.5px] text-ink-3">{{ module.key }}</span></div>
                    @if (module.description) {<div class="text-[11px] text-ink-3">{{ module.description }}</div>}
                  </td>
                  <td class="py-2 pr-3"><div class="flex flex-wrap gap-1">@for (action of module.actions; track action) {<span [class]="tag('b')">{{ actionName(action) }}</span>}</div></td>
                  <td class="py-2 pr-3">@if (module.is_active) {<span [class]="tag('g')">Ativo</span>} @else {<span [class]="tag('n')">Inativo</span>}</td>
                  <td class="py-2 text-right">
                    @if (can('update')) {<button type="button" [class]="ui.rowAction" title="Editar" [attr.aria-label]="'Editar ' + module.name" (click)="open(module)" [innerHTML]="icons.edit | safeHtml"></button>}
                  </td>
                </tr>
              }
            </tbody>
            <tfoot>
              <tr class="border-t border-line text-[10.5px] text-ink-3">
                <td colspan="3" class="pt-2.5">{{ modules().length }} {{ modules().length === 1 ? 'módulo' : 'módulos' }}</td>
                <td colspan="2" class="pt-2.5 text-right">Copyright © 2026 ASAM</td>
              </tr>
            </tfoot>
          </table>
        }
      </div>
    </section>
  `,
})
export class ModulesPageComponent {
  readonly ui = ui;
  readonly tag = tag;
  readonly icons = ROW_ICONS;

  private readonly api = inject(ApiResource);
  private readonly auth = inject(AuthStore);
  private readonly aside = inject(AsideService);

  readonly modules = signal<AccessModule[]>([]);
  readonly actions = signal<AccessAction[]>([]);
  readonly loading = signal(true);
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly inactive = computed(() => this.modules().filter(module => !module.is_active).length);
  readonly can = (action: string) => this.auth.can()('access-control', action);

  constructor() { void this.load(); }

  actionName(key: string): string { return this.actions().find(action => action.key === key)?.name ?? key; }

  open(record: AccessModule | null): void {
    this.aside.open(ModuleFormComponent, {
      inputs: { record, actions: this.actions() },
      outputs: { saved: () => { this.notice.set(record ? 'Módulo atualizado.' : 'Módulo criado; você recebeu as permissões dele.'); void this.load(); void this.auth.loadAccess(true); } },
      title: record ? `Editar módulo · ${record.name}` : 'Novo módulo',
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `module-${record?.key ?? 'new'}`,
    });
  }

  newAction(): void {
    this.aside.open(ActionFormComponent, {
      outputs: { saved: () => { this.notice.set('Ação criada.'); void this.load(); } },
      title: 'Nova ação', target: 'custom', size: EAsideCustomSize.w40, id: 'action-new',
    });
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const [modules, actions] = await Promise.all([this.api.get<AccessModule[]>('modules'), this.api.get<AccessAction[]>('actions')]);
      this.modules.set(modules);
      this.actions.set(actions);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}

import { NgComponentOutlet } from '@angular/common';
import { Component, computed, effect, inject, signal, Type, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { shortDate } from '../../../../core/format';
import { AuthStore } from '../../../auth/states/auth.store';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { CrudFormComponent } from '../../components/crud-form/crud-form.component';
import { CrudTableComponent } from '../../components/crud-table/crud-table.component';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { CrudRow, DetailAction, DetailConfig, DetailSummary, DetailTab } from '../../crud.models';

/** Tela de detalhe genérica: cabeçalho com o registro, resumo e abas (cadastros filhos ou componentes próprios). */
@Component({
  selector: 'app-detail-page',
  standalone: true,
  imports: [RouterLink, CrudTableComponent, NgComponentOutlet],
  template: `
    <a class="mb-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-2 no-underline hover:text-unip" [routerLink]="config().back.route">
      <svg class="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M20 12H4M10 6l-6 6 6 6"/></svg>{{ config().back.label }}
    </a>
    @if (notice()) {<div [class]="ui.notice" role="status">{{ notice() }}</div>}
    @if (error()) {<div [class]="ui.warning" role="alert">{{ error() }}</div>}
    @if (record(); as row) {
      @if (panelType(); as panel) {
        @if (config().edit && can('update')) {<div class="mb-2 flex justify-end"><button type="button" [class]="ui.btnOutline" (click)="edit(row)" data-testid="detail-edit">Editar</button></div>}
        <ng-container *ngComponentOutlet="panel; inputs: { id: id(), record: row, reload: reloader }" />
      } @else {
      <section [class]="ui.panel + ' mb-3.5'">
        <div [class]="ui.cardHead">
          <div>
            <h2 class="text-[16px] font-bold text-ink" data-testid="detail-title">{{ config().title(row) }}</h2>
            @if (config().subtitle) {<div [class]="ui.cardSub">{{ config().subtitle!(row) }}</div>}
          </div>
          <div class="flex flex-wrap items-center gap-2">
            @for (action of config().actions ?? []; track action.label) {
              @if (can(action.action ?? 'update') && !action.hide?.(row)) {<button type="button" [class]="ui.btnOutline" (click)="run(action)" [attr.data-testid]="'action-' + action.label">{{ action.label }}</button>}
            }
            @if (config().edit && can('update')) {<button type="button" [class]="ui.btnOutline" (click)="edit(row)" data-testid="detail-edit">Editar</button>}
          </div>
        </div>
        <div class="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-x-5 gap-y-3 px-[18px] pt-2 pb-[18px]">
          @for (item of config().summary; track item.label) {
            <div class="min-w-0">
              <div class="text-[10px] font-semibold uppercase tracking-[.045em] text-ink-3">{{ item.label }}</div>
              @if (item.kind === 'tone') {<span [class]="tag(tone(item, row).tone)">{{ tone(item, row).label }}</span>}
              @else {<div class="mt-0.5 truncate text-[12.5px] text-ink" [title]="show(item, row)">{{ show(item, row) }}</div>}
            </div>
          }
        </div>
      </section>
      }
      <section [class]="ui.panel" id="process-tabs">
        <div class="px-4 pt-4"><div [class]="ui.pillTabs" role="tablist">
          @for (tab of tabs(); track tab.key) {
            <button type="button" role="tab" [class]="ui.pillTab" [attr.aria-pressed]="active()?.key === tab.key" [attr.data-testid]="'tab-' + tab.key" (click)="select(tab)">{{ tab.label }}</button>
          }
        </div></div>
        <div class="p-1">
          @if (active(); as tab) {
            @if (tab.crud) {@for (version of [refreshed()]; track version) {<app-crud-table [config]="tab.crud" [pathParams]="{ id: id() }" />}}
            @else if (outlet(); as component) {<ng-container *ngComponentOutlet="component; inputs: { id: id(), record: row }" />}
          }
        </div>
      </section>
    } @else if (!error()) {
      <div [class]="ui.state"><div [class]="ui.spinner"></div>Carregando…</div>
    }
  `,
})
export class DetailPageComponent {
  readonly ui = ui;
  readonly tag = tag;

  private readonly api = inject(ApiResource);
  private readonly auth = inject(AuthStore);
  private readonly aside = inject(AsideService);
  private readonly route = inject(ActivatedRoute);
  private readonly data = toSignal(this.route.data, { requireSync: true });
  private readonly paramMap = toSignal(this.route.paramMap, { requireSync: true });
  /** `?aba=chave` abre uma aba (ex.: o botão Testes de Personalidade do overview da turma abre Interesses). */
  private readonly queryTab = toSignal(this.route.queryParamMap, { requireSync: true });

  readonly config = computed(() => this.data()['detail'] as DetailConfig);
  readonly id = computed(() => this.paramMap().get('id') ?? '');
  readonly record = signal<CrudRow | null>(null);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly refreshed = signal(0);
  private readonly confirm = inject(ConfirmService);
  readonly active = signal<DetailTab | null>(null);
  readonly outlet = signal<Type<unknown> | null>(null);
  readonly panelType = signal<Type<unknown> | null>(null);
  /** Entregue ao painel próprio para recarregar o registro e as abas depois de uma ação. */
  readonly reloader = async (): Promise<void> => {
    await this.load(this.config(), this.id());
    this.refreshed.update(value => value + 1);
  };

  readonly can = (action: string) => this.auth.can()(this.config().module, action);
  readonly tabs = computed(() => this.config().tabs.filter(tab => this.auth.can()(tab.module ?? this.config().module, 'view')));

  constructor() {
    effect(() => {
      const id = this.id();
      const config = this.config();
      untracked(() => { this.record.set(null); this.active.set(null); void this.load(config, id); });
    });
    effect(() => {
      const key = this.queryTab().get('aba');
      const tab = key ? this.tabs().find(item => item.key === key) : null;
      if (tab && this.record()) untracked(() => { if (this.active()?.key !== tab.key) { void this.select(tab); document.getElementById('process-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
    });
  }

  show(item: DetailSummary, row: CrudRow): string {
    const value = item.value(row);
    if (value === null || value === undefined || value === '') return '—';
    switch (item.kind) {
      case 'date': return shortDate(value);
      case 'datetime': return shortDate(value, true);
      case 'bool': return value ? 'Sim' : 'Não';
      case 'money': return Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
      default: return String(value);
    }
  }

  tone(item: DetailSummary, row: CrudRow): { label: string; tone: string } {
    const value = String(item.value(row) ?? '');
    return item.map?.[value] ?? { label: value || '—', tone: 'n' };
  }

  async select(tab: DetailTab): Promise<void> {
    this.active.set(tab);
    this.outlet.set(null);
    if (tab.component) this.outlet.set(await tab.component() as Type<unknown>);
  }

  async run(action: DetailAction): Promise<void> {
    this.error.set(null);
    this.notice.set(null);
    if (action.confirm && !await this.confirm.ask(action.confirm)) return;
    try {
      await this.api.create(action.path(this.id()), action.body ?? {});
      this.notice.set(action.done);
      await this.load(this.config(), this.id());
      this.refreshed.update(value => value + 1);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  async edit(row: CrudRow): Promise<void> {
    const config = this.config();
    if (!config.edit) return;
    const form = config.edit.form ? await config.edit.form() : CrudFormComponent;
    this.aside.open(form, {
      inputs: { config: config.edit, record: row, resource: config.resource },
      outputs: { saved: () => void this.load(config, this.id()) },
      title: `Editar ${config.edit.singular}`,
      target: 'custom',
      size: config.edit.asideSize === 'w60' ? EAsideCustomSize.w60 : EAsideCustomSize.w50,
      id: `${config.resource}-${this.id()}`,
    });
  }

  private async load(config: DetailConfig, id: string): Promise<void> {
    this.error.set(null);
    try {
      this.record.set(await this.api.get<CrudRow>(`${config.resource}/${id}`, config.params ?? {}));
      if (config.panel && !this.panelType()) this.panelType.set(await config.panel() as Type<unknown>);
      const wanted = this.queryTab().get('aba');
      const first = this.tabs().find(tab => tab.key === wanted) ?? this.tabs()[0];
      if (first && !this.active()) await this.select(first);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }
}

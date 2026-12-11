import { NgComponentOutlet } from '@angular/common';
import { Component, computed, effect, inject, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { shortDate } from '../../../../core/format';
import { AuthStore } from '../../../auth/states/auth.store';
import { tag, ui } from '../../../../shared/ui/tw';
import { CrudFormComponent } from '../../components/crud-form/crud-form.component';
import { CrudTableComponent } from '../../components/crud-table/crud-table.component';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { CrudRow, DetailAction, DetailConfig, DetailSummary, DetailTab } from '../../models/crud.models';
import { DetailPageStore } from '../../states/detail-page.store';

/** Tela de detalhe genérica: cabeçalho com o registro, resumo e abas (cadastros filhos ou componentes próprios). */
@Component({
  selector: 'app-detail-page',
  standalone: true,
  imports: [RouterLink, CrudTableComponent, NgComponentOutlet],
  providers: [DetailPageStore],
  templateUrl: './detail-page.component.html',
})
export class DetailPageComponent {
  readonly ui = ui;
  readonly tag = tag;

  private readonly store = inject(DetailPageStore);
  private readonly auth = inject(AuthStore);
  private readonly aside = inject(AsideService);
  private readonly route = inject(ActivatedRoute);
  private readonly data = toSignal(this.route.data, { requireSync: true });
  private readonly paramMap = toSignal(this.route.paramMap, { requireSync: true });
  /** `?aba=chave` abre uma aba (ex.: o botão Testes de Personalidade do overview da turma abre Interesses). */
  private readonly queryTab = toSignal(this.route.queryParamMap, { requireSync: true });

  readonly config = computed(() => this.data()['detail'] as DetailConfig);
  readonly id = computed(() => this.paramMap().get('id') ?? '');
  readonly record = this.store.record;
  readonly error = this.store.error;
  readonly notice = this.store.notice;
  readonly refreshed = this.store.refreshed;
  readonly active = this.store.active;
  readonly outlet = this.store.outlet;
  private readonly confirm = inject(ConfirmService);
  /** Recarrega o registro e as abas depois de uma ação. */
  readonly reloader = async (): Promise<void> => {
    await this.load();
    this.store.markRefreshed();
  };

  readonly can = (action: string) => this.auth.can()(this.config().module, action);
  readonly tabs = computed(() => this.config().tabs.filter(tab => this.auth.can()(tab.module ?? this.config().module, 'view')));

  constructor() {
    effect(() => {
      const id = this.id();
      const config = this.config();
      untracked(() => { this.store.clear(); void this.load(config, id); });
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

  select(tab: DetailTab): Promise<void> { return this.store.select(tab); }

  async run(action: DetailAction): Promise<void> {
    this.store.clearMessages();
    if (action.confirm && !await this.confirm.ask(action.confirm)) return;
    if (await this.store.run(action, this.id())) await this.reloader();
  }

  async edit(row: CrudRow): Promise<void> {
    const config = this.config();
    if (!config.edit) return;
    const form = config.edit.form ? await config.edit.form() : CrudFormComponent;
    this.aside.open(form, {
      inputs: { config: config.edit, record: row, resource: config.resource },
      outputs: { saved: () => void this.load() },
      title: `Editar ${config.edit.singular}`,
      target: 'custom',
      size: config.edit.asideSize === 'w60' ? EAsideCustomSize.w60 : EAsideCustomSize.w50,
      id: `${config.resource}-${this.id()}`,
    });
  }

  private load(config = this.config(), id = this.id()): Promise<void> {
    return this.store.load(config, id, this.tabs(), this.queryTab().get('aba'));
  }
}

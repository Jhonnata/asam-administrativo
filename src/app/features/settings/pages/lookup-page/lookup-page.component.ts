import { Component, computed, effect, inject, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { AsideService, EAsideCustomSize, SafeHtmlPipe } from '@algures/components';
import { v2Table } from '../../../../core/v2-table';
import { ROW_ICONS } from '../../../../shared/components/row-icons';
import { StatusFilterComponent, statusParams } from '../../../../shared/components/status-filter/status-filter.component';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { ui } from '../../../../shared/ui/tw';
import { LookupFormComponent } from '../../components/lookup-form/lookup-form.component';
import { LookupTableComponent } from '../../components/lookup-table/lookup-table.component';
import { LOOKUP_SORT_FIELDS } from '../../configs/lookup.configs';
import { LookupConfig, LookupFormValue, LookupRecord } from '../../models/lookup.models';
import { LookupStore } from '../../states/lookup.store';

/**
 * Cadastros auxiliares (módulo `settings`): uma tela para departamentos, profissões, escolaridades
 * e modalidades, e também para os perfis legados (módulo `access-control`), configurada pelo `data`
 * da rota. Nome e situação se editam direto na tabela.
 */
@Component({
  selector: 'app-lookup-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [LookupTableComponent, StatusFilterComponent, SafeHtmlPipe],
  providers: [LookupStore],
  templateUrl: './lookup-page.component.html',
})
export class LookupPageComponent {
  readonly ui = ui;
  readonly icons = ROW_ICONS;
  readonly store = inject(LookupStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(LookupTableComponent);
  private readonly data = toSignal(inject(ActivatedRoute).data, { requireSync: true });

  /** Uma configuração por cadastro; os filtros são relidos a cada carga. */
  readonly remote = computed(() => v2Table(this.store.config().resource, () => statusParams(this.store.status()), LOOKUP_SORT_FIELDS));

  constructor() {
    this.store.setConfig(this.data()['lookup'] as LookupConfig);
    effect(() => {
      const config = this.data()['lookup'] as LookupConfig;
      untracked(() => { if (config !== this.store.config()) this.store.setConfig(config); });
    });
    // troca de filtro ou de cadastro, ou alteração gravada: recarrega a tabela
    effect(() => {
      this.store.status();
      this.store.config();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: LookupRecord | null): void {
    const config = this.store.config();
    this.store.openForm();
    this.aside.open(LookupFormComponent, {
      inputs: { config, record, state: this.store.form },
      outputs: {
        submitted: (value: LookupFormValue) => void this.save(record, value),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? `Editar ${config.singular}` : `Novo ${config.singular}`,
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `${config.resource}-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: LookupRecord): Promise<void> {
    const ok = await this.confirm.ask({ title: `Excluir ${this.store.config().singular}`, message: `Excluir "${record.name}"? Ele poderá ser restaurado depois.`, confirmLabel: 'Excluir', danger: true });
    if (ok) await this.store.remove(record);
  }

  private async save(record: LookupRecord | null, value: LookupFormValue): Promise<void> {
    if (await this.store.save(record, value)) this.aside.close('custom');
  }
}

import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { SelectBox } from '@algures/components';
import { FormsModule } from '@angular/forms';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { confirmRemove } from '@shared/records/records.utils';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { FormBuilderComponent } from '../../components/form-builder/form-builder.component';
import { FormItemTableComponent } from '../../components/form-list-table/form-list-table.component';
import { FormItem } from '../../models/form-list.models';
import { FormItemStore } from '../../states/form-list.store';
import { FORM_STATUS_OPTIONS } from '../../configs/form-list.configs';
import { FormSendComponent } from '../../components/form-send/form-send.component';
import { FormAnswersComponent } from '../../components/form-answers/form-answers.component';
/** Formulários (módulo `documents`). */
@Component({
  selector: 'app-form-list-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ListCardComponent, FormItemTableComponent, SelectBox, FormsModule],
  providers: [FormItemStore],
  templateUrl: './form-list-page.component.html',
})
export class FormItemPageComponent {
  readonly ui = ui;
  readonly store = inject(FormItemStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(FormItemTableComponent);

  readonly remote = v2Table('forms', () => this.store.query());
  readonly statusOptions = FORM_STATUS_OPTIONS;

  constructor() {
    effect(() => {
      this.store.status();
      this.store.filters();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: FormItem | null): void {
    this.aside.open(FormBuilderComponent, {
      inputs: { record },
      outputs: { saved: () => this.store.changed(record ? 'Registro atualizado.' : 'Registro criado.') },
      title: record ? 'Editar formulário' : 'Novo formulário',
      target: 'custom',
      size: EAsideCustomSize.w50,
      id: `forms-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: FormItem): Promise<void> {
    const ok = await confirmRemove(this.confirm, { singular: 'formulário', feminine: false, permanent: true, name: record.name });
    if (ok) await this.store.removeRecord(record.id);
  }

  send(record: FormItem): void {
    this.aside.open(FormSendComponent, {
      inputs: { row: record },
      outputs: { changed: () => this.table()?.reload() },
      title: `Enviar: ${record.name}`,
      target: 'custom', size: EAsideCustomSize.w40, id: `forms-send-${record.id}`,
    });
  }

  answers(record: FormItem): void {
    this.aside.open(FormAnswersComponent, {
      inputs: { row: record },
      outputs: { changed: () => this.table()?.reload() },
      title: `Respostas: ${record.name}`,
      target: 'custom', size: EAsideCustomSize.w60, id: `forms-answers-${record.id}`,
    });
  }

  async publish(record: FormItem): Promise<void> {
    await this.store.action(`forms/${record.id}/publish`, 'Formulário publicado.');
  }

  async archive(record: FormItem): Promise<void> {
    const ok = await this.confirm.ask({ title: 'Arquivar formulário', message: `Arquivar "${record.name}"? Ele deixa de ser enviado.`, confirmLabel: 'Arquivar', danger: true });
    if (!ok) return;
    await this.store.action(`forms/${record.id}/archive`, 'Formulário arquivado.');
  }
}

import { Component, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { StatusFilter, StatusFilterComponent, statusParams } from '@shared/components/status-filter/status-filter.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { IconBlockFormComponent } from '../../components/icon-block-form/icon-block-form.component';
import { IconBlockTableComponent } from '../../components/icon-block-table/icon-block-table.component';
import { SiteOrderComponent } from '../../components/site-order/site-order.component';
import { IconBlock, IconBlockValue } from '../../models/site.models';
import { IconBlocksStore } from '../../states/icon-blocks.store';

/** Blocos de ícones usados nas páginas do site. */
@Component({
  selector: 'app-icon-blocks-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [RouterLink, IconBlockTableComponent, StatusFilterComponent],
  providers: [IconBlocksStore],
  templateUrl: './icon-blocks-page.component.html',
})
export class IconBlocksPageComponent {
  readonly ui = ui;
  readonly store = inject(IconBlocksStore);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(IconBlockTableComponent);

  readonly status = signal<StatusFilter>('active');
  readonly remote = v2Table('site/icon-blocks', () => statusParams(this.status()));

  constructor() {
    effect(() => {
      this.store.version();
      this.status();
      untracked(() => this.table()?.reload());
    });
  }

  open(block: IconBlock | null): void {
    this.store.clearFormError();
    this.aside.open(IconBlockFormComponent, {
      inputs: {
        initial: block ? {
          title: block.title, caption: block.caption ?? '', color: block.color ?? '', icon: block.icon ?? '',
          btn: block.btn ?? '', btnLink: block.btn_link ?? '', activated: block.activated,
        } satisfies IconBlockValue : null,
        saving: this.store.saving,
        error: this.store.formError,
      },
      outputs: {
        submitted: (value: IconBlockValue) => void this.save(block, value),
        cancelled: () => this.aside.close('custom'),
      },
      title: block ? `Editar Bloco · ${block.title}` : 'Cadastrar Bloco',
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `icon-block-${block?.id ?? 'new'}`,
    });
  }

  order(): void {
    this.aside.open(SiteOrderComponent, {
      inputs: { resource: 'icon-blocks' },
      outputs: { changed: () => this.store.changed('Ordem gravada.') },
      title: 'Ordenar blocos', target: 'custom', size: EAsideCustomSize.w40, id: 'icon-blocks-order',
    });
  }

  async remove(block: IconBlock): Promise<void> {
    if (await this.confirm.ask({ title: `Deletar Bloco | ${block.title}`, message: 'Realmente deseja deletar este bloco?', confirmLabel: 'Deletar', danger: true })) {
      await this.store.remove(block);
    }
  }

  private async save(block: IconBlock | null, value: IconBlockValue): Promise<void> {
    if (await this.store.save(block?.id ?? null, value)) this.aside.close('custom');
  }
}

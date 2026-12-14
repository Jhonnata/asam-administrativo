import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, input, OnInit, output } from '@angular/core';
import { AsideService } from '@algures/components';
import { PublicId } from '@core/utils/public-id';
import { ui } from '@shared/ui/tw';
import { OrderResource } from '../../models/site.models';
import { SiteOrderStore } from '../../states/site-order.store';

/**
 * "Ordenar" do legado (sliders, menu, FAQ, depoimentos e blocos): arrastar e gravar.
 * Aberto no painel lateral pela barra da tabela, por isso tem a própria store.
 */
@Component({
  selector: 'app-site-order',
  standalone: true,
  imports: [CdkDropList, CdkDrag, CdkDragHandle, NgTemplateOutlet],
  providers: [SiteOrderStore],
  templateUrl: './site-order.component.html',
})
export class SiteOrderComponent implements OnInit {
  readonly resource = input.required<OrderResource>();
  readonly changed = output<void>();
  readonly ui = ui;
  readonly store = inject(SiteOrderStore);
  private readonly aside = inject(AsideService);

  ngOnInit(): void {
    void this.store.load(this.resource());
  }

  drop(parent: PublicId | null, event: CdkDragDrop<unknown>): void {
    this.store.move(parent, event.previousIndex, event.currentIndex);
  }

  async save(): Promise<void> {
    if (!(await this.store.save())) return;
    this.changed.emit();
    this.aside.close('custom');
  }

  cancel(): void {
    this.aside.close('custom');
  }
}

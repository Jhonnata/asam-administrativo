import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { SelectBox } from '@algures/components';
import { FormsModule } from '@angular/forms';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { confirmRemove } from '@shared/records/records.utils';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { CanvasItemFormComponent } from '../../components/canvas-form/canvas-form.component';
import { CanvasItemTableComponent } from '../../components/canvas-table/canvas-table.component';
import { CanvasItem, CanvasItemBody } from '../../models/canvas.models';
import { CanvasItemStore } from '../../states/canvas.store';
import { Router } from '@angular/router';
/** Canvas (módulo `assessments`). */
@Component({
  selector: 'app-canvas-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ListCardComponent, CanvasItemTableComponent, SelectBox, FormsModule],
  providers: [CanvasItemStore],
  templateUrl: './canvas-page.component.html',
})
export class CanvasItemPageComponent {
  readonly ui = ui;
  readonly store = inject(CanvasItemStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(CanvasItemTableComponent);

  readonly remote = v2Table('canvas', () => this.store.query(), { name: 'name', created_at: 'created_at' });
  readonly publishedOptions = [{ id: 'all', text: 'Todos' }, { id: 1, text: 'Publicados' }, { id: 0, text: 'Rascunhos' }];
  private readonly router = inject(Router);

  constructor() {
    effect(() => {
      this.store.status();
      this.store.filters();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: CanvasItem | null): void {
    this.store.resetForm();
    this.aside.open(CanvasItemFormComponent, {
      inputs: { record, state: this.store.form },
      outputs: {
        submitted: (body: CanvasItemBody) => void this.save(record, body),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? 'Editar canvas' : 'Novo canvas',
      target: 'custom',
      size: EAsideCustomSize.w50,
      id: `canvas-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: CanvasItem): Promise<void> {
    const ok = await confirmRemove(this.confirm, { singular: 'canvas', feminine: false, name: record.name });
    if (ok) await this.store.removeRecord(record.id);
  }

  private async save(record: CanvasItem | null, body: CanvasItemBody): Promise<void> {
    if (await this.store.save(record, body)) this.aside.close('custom');
  }

  openWorks(record: CanvasItem): void {
    void this.router.navigate(['/academico/canvas', record.id, 'trabalhos']);
  }
}

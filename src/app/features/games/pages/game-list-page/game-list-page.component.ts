import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { SelectBox } from '@algures/components';
import { FormsModule } from '@angular/forms';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { confirmRemove } from '@shared/records/records.utils';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { GameItemFormComponent } from '../../components/game-list-form/game-list-form.component';
import { GameItemTableComponent } from '../../components/game-list-table/game-list-table.component';
import { GameItem, GameItemBody } from '../../models/game-list.models';
import { GameItemStore } from '../../states/game-list.store';
import { Router } from '@angular/router';
/** Jogos (módulo `assessments`). */
@Component({
  selector: 'app-game-list-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ListCardComponent, GameItemTableComponent, SelectBox, FormsModule],
  providers: [GameItemStore],
  templateUrl: './game-list-page.component.html',
})
export class GameItemPageComponent {
  readonly ui = ui;
  readonly store = inject(GameItemStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(GameItemTableComponent);

  readonly remote = v2Table('games', () => this.store.query(), { name: 'name', created_at: 'created_at' });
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

  open(record: GameItem | null): void {
    this.store.resetForm();
    this.aside.open(GameItemFormComponent, {
      inputs: { record, state: this.store.form },
      outputs: {
        submitted: (body: GameItemBody) => void this.save(record, body),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? 'Editar jogo' : 'Novo jogo',
      target: 'custom',
      size: EAsideCustomSize.w50,
      id: `games-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: GameItem): Promise<void> {
    const ok = await confirmRemove(this.confirm, { singular: 'jogo', feminine: false, name: record.name });
    if (ok) await this.store.removeRecord(record.id);
  }

  private async save(record: GameItem | null, body: GameItemBody): Promise<void> {
    if (await this.store.save(record, body)) this.aside.close('custom');
  }

  openDetails(record: GameItem): void {
    void this.router.navigate(['/academico/jogos', record.id]);
  }
}

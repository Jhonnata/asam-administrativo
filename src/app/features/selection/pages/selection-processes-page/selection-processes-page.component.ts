import { Component, inject, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AsideService, EAsideCustomSize, ToggleSwitchComponent } from '@algures/components';
import { GridTableComponent, NGridColumn } from '../../../../shared/components/grid-table';
import { remoteTable } from '../../../../core/remote-table';
import { gridComments, gridPreferencesUrl } from '../../../../core/grid-comments';
import { formatDate } from '../../../apprentices/models/apprentice.models';
import { tag, ui } from '../../../../shared/ui/tw';
import { PROCESS_COLUMNS } from '../../configs/processes.configs';
import { SELECTION_PROCESSES } from '../../../crud/configs/selection.configs';
import { birthLabel, processRemaining, processSituation } from '../../selection.utils';
import { ProcessesPageStore } from '../../states/processes-page.store';

/** Processos de triagem no padrão de tabela do dashprocess: nome com o público embaixo e período/situação em tags. */
@Component({
  selector: 'app-selection-processes-page',
  standalone: true,
  imports: [GridTableComponent, NGridColumn, FormsModule, RouterLink, ToggleSwitchComponent],
  providers: [ProcessesPageStore],
  templateUrl: './selection-processes-page.component.html',
})
export class SelectionProcessesPageComponent {
  readonly gridPreferencesUrl = gridPreferencesUrl;
  readonly ui = ui;
  readonly tag = tag;
  readonly remote = remoteTable('selection-processes', { status: 'inProgress', with_comments: 1 }, { name: 'name', startedAt: 'started_at' });
  readonly comments = gridComments('admin-selection-processes');
  readonly columns = PROCESS_COLUMNS;
  readonly formatDate = formatDate;

  readonly situation = processSituation;
  readonly remaining = processRemaining;
  readonly birth = birthLabel;

  private readonly store = inject(ProcessesPageStore);
  private readonly aside = inject(AsideService);
  private readonly grid = viewChild<GridTableComponent>('coursesGrid');
  readonly canEdit = this.store.canEdit;
  readonly error = this.store.error;

  async setActive(row: Record<string, any>, activated: boolean): Promise<void> {
    if (activated === !!row['activated']) return;
    const saved = await this.store.setActive(row['id'], activated);
    if (saved) row['activated'] = activated;
    else this.grid()?.reload();
  }

  /** Abre o mesmo formulário da lista completa. */
  async edit(row: Record<string, any>): Promise<void> {
    const record = await this.store.record(row['id']);
    if (!record) return;
    const { SelectionProcessFormComponent } = await import('../../components/selection-process-form/selection-process-form.component');
    this.aside.open(SelectionProcessFormComponent, {
      inputs: { config: SELECTION_PROCESSES, record, resource: 'selection-processes' },
      outputs: { saved: () => this.grid()?.reload() },
      title: `Editar ${SELECTION_PROCESSES.singular}`, target: 'custom', size: EAsideCustomSize.w60, id: `selection-processes-${row['id']}`,
    });
  }
}

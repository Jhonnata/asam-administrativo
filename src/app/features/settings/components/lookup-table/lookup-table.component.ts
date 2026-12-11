import { Component, computed, input, output, viewChild } from '@angular/core';
import { SafeHtmlPipe } from '@algures/components';
import { shortDate } from '../../../../core/format';
import { gridPreferencesUrl } from '../../../../core/grid-comments';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '../../../../shared/components/grid-table';
import { ROW_ICONS } from '../../../../shared/components/row-icons';
import { tag, ui } from '../../../../shared/ui/tw';
import { LookupConfig, LookupPermissions, LookupRecord } from '../../models/lookup.models';

/** Tabela de um cadastro auxiliar: mostra a lista e avisa o que a pessoa pediu para fazer em cada linha. */
@Component({
  selector: 'app-lookup-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, SafeHtmlPipe],
  templateUrl: './lookup-table.component.html',
})
export class LookupTableComponent {
  readonly config = input.required<LookupConfig>();
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<LookupPermissions>();

  readonly edit = output<LookupRecord>();
  readonly remove = output<LookupRecord>();
  readonly restore = output<LookupRecord>();
  /** Alteração feita na própria célula, já gravada. */
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly icons = ROW_ICONS;
  readonly date = (value: unknown) => shortDate(value);
  readonly tableKey = computed(() => `admin-${this.config().resource}-v1`);
  readonly preferencesUrl = computed(() => gridPreferencesUrl(this.tableKey()));

  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

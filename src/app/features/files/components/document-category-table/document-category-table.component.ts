import { Component, input, output, viewChild } from '@angular/core';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { GridRemoteConfig, GridTableComponent, IGridColumn, NGridColumn } from '@shared/components/grid-table';
import { RowActionsComponent } from '@shared/components/row-actions/row-actions.component';
import { tag, ui } from '@shared/ui/tw';
import { DOCUMENT_CATEGORY_TABLE_KEY } from '../../configs/document-category.configs';
import { DocumentCategory, DocumentCategoryPermissions } from '../../models/document-category.models';

/** Tabela de Categorias de documentos: mostra a lista e avisa o que a pessoa pediu para fazer em cada linha. */
@Component({
  selector: 'app-document-category-table',
  standalone: true,
  host: { class: 'contents' },
  imports: [GridTableComponent, NGridColumn, RowActionsComponent],
  templateUrl: './document-category-table.component.html',
})
export class DocumentCategoryTableComponent {
  readonly columns = input.required<IGridColumn[]>();
  readonly remote = input.required<GridRemoteConfig>();
  readonly permissions = input.required<DocumentCategoryPermissions>();

  readonly edit = output<DocumentCategory>();
  readonly remove = output<DocumentCategory>();
  readonly restore = output<DocumentCategory>();
  /** Alteração feita na própria célula, já gravada. */
  readonly changed = output<string>();

  readonly ui = ui;
  readonly tag = tag;
  readonly tableKey = DOCUMENT_CATEGORY_TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(DOCUMENT_CATEGORY_TABLE_KEY);

  private readonly grid = viewChild(GridTableComponent);

  reload(): void {
    this.grid()?.reload();
  }
}

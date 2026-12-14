import { Component, input, output } from '@angular/core';
import { SafeHtmlPipe } from '@algures/components';
import { ROW_ICONS } from '@shared/components/row-icons';
import { ui } from '@shared/ui/tw';

/** Botões da linha: os extras do módulo (conteúdo) e, em seguida, editar/excluir ou restaurar. */
@Component({
  selector: 'app-row-actions',
  standalone: true,
  host: { class: 'contents' },
  imports: [SafeHtmlPipe],
  templateUrl: './row-actions.component.html',
})
export class RowActionsComponent {
  readonly deleted = input(false);
  readonly canUpdate = input(false);
  readonly canDelete = input(false);

  readonly edit = output<void>();
  readonly remove = output<void>();
  readonly restore = output<void>();

  readonly ui = ui;
  readonly icons = ROW_ICONS;
}

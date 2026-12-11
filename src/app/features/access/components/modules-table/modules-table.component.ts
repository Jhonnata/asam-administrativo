import { Component, input, output } from '@angular/core';
import { SafeHtmlPipe } from '@algures/components';
import { ROW_ICONS } from '../../../../shared/components/row-icons';
import { tag, ui } from '../../../../shared/ui/tw';
import { AccessAction, AccessModule } from '../../models/access.models';

/** Tabela dos módulos com as ações de cada um. */
@Component({
  selector: 'app-modules-table',
  standalone: true,
  imports: [SafeHtmlPipe],
  templateUrl: './modules-table.component.html',
})
export class ModulesTableComponent {
  readonly modules = input.required<AccessModule[]>();
  readonly actions = input.required<AccessAction[]>();
  readonly canUpdate = input(false);
  readonly edit = output<AccessModule>();

  readonly ui = ui;
  readonly tag = tag;
  readonly icons = ROW_ICONS;

  actionName(key: string): string { return this.actions().find(action => action.key === key)?.name ?? key; }
}

import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SafeHtmlPipe } from '@algures/components';
import { ROW_ICONS } from '../../../../shared/components/row-icons';
import { tag, ui } from '../../../../shared/ui/tw';
import { NavigationItem } from '../../models/access.models';
import { MenuPermissions, TreeRow } from '../../models/menu-page.models';

/** Árvore do menu em tabela. */
@Component({
  selector: 'app-menu-table',
  standalone: true,
  imports: [SafeHtmlPipe, RouterLink],
  templateUrl: './menu-table.component.html',
})
export class MenuTableComponent {
  readonly rows = input.required<TreeRow[]>();
  readonly withoutModule = input(0);
  readonly permissions = input.required<MenuPermissions>();

  /** Novo item dentro do grupo (id). */
  readonly add = output<number>();
  readonly edit = output<NavigationItem>();
  readonly remove = output<TreeRow>();
  readonly restore = output<NavigationItem>();

  readonly ui = ui;
  readonly tag = tag;
  readonly icons = ROW_ICONS;
}

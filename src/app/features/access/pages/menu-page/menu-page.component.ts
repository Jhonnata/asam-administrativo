import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, EAsideCustomSize, InputComponent, SafeHtmlPipe } from '@algures/components';
import { ROW_ICONS } from '../../../../shared/components/row-icons';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { ui } from '../../../../shared/ui/tw';
import { MenuItemFormComponent } from '../../components/menu-item-form/menu-item-form.component';
import { MenuTableComponent } from '../../components/menu-table/menu-table.component';
import { NavigationItem } from '../../models/access.models';
import { MenuItemFormValue, TreeRow } from '../../models/menu-page.models';
import { MenuStore } from '../../states/menu.store';

/**
 * Editor do menu (o "Permissão Módulo" do legado). Os itens vêm da tabela `nav`, compartilhada com o
 * sistema antigo; quem vê cada link é decidido pelo módulo ligado a ele, não mais por perfil ou usuário
 * (isso agora é a matriz de Permissões de usuários).
 */
@Component({
  selector: 'app-menu-page',
  standalone: true,
  imports: [SafeHtmlPipe, FormsModule, InputComponent, MenuTableComponent],
  providers: [MenuStore],
  templateUrl: './menu-page.component.html',
})
export class MenuPageComponent {
  readonly ui = ui;
  readonly icons = ROW_ICONS;
  readonly store = inject(MenuStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);

  constructor() { void this.store.load(); }

  open(record: NavigationItem | null, parent: number | null): void {
    this.store.resetForm();
    this.aside.open(MenuItemFormComponent, {
      inputs: { record, parent, groups: this.store.groupOptions(record), modules: this.store.modules(), state: this.store.form },
      outputs: {
        submitted: (value: MenuItemFormValue) => void this.save(record, value),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? `Editar item · ${record.title}` : 'Novo item do menu',
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `menu-item-${record?.id ?? 'new'}`,
    });
  }

  async remove(row: TreeRow): Promise<void> {
    if (row.isGroup && row.children) {
      this.store.refuseGroup(row.item.title);
      return;
    }
    const ok = await this.confirm.ask({ title: 'Excluir item do menu', message: `Excluir "${row.item.title}" do menu? Ele poderá ser restaurado depois.`, confirmLabel: 'Excluir', danger: true });
    if (ok) await this.store.remove(row);
  }

  private async save(record: NavigationItem | null, value: MenuItemFormValue): Promise<void> {
    if (await this.store.save(record, value)) this.aside.close('custom');
  }
}

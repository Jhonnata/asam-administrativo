import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { FormState } from '../../../../shared/models/form-state.models';
import { ui } from '../../../../shared/ui/tw';
import { MENU_ROOT } from '../../configs/access.configs';
import { AccessModule, NavigationItem } from '../../models/access.models';
import { GroupOption } from '../../models/menu-item-form.models';
import { MenuItemFormValue } from '../../models/menu-page.models';

/**
 * Cria ou altera um item do menu (tabela `nav`). Sem link é um grupo; com link, o módulo
 * escolhido decide quem vê o item (quem tem "ver" nele).
 */
@Component({
  selector: 'app-menu-item-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  templateUrl: './menu-item-form.component.html',
})
export class MenuItemFormComponent implements OnInit {
  readonly record = input<NavigationItem | null>(null);
  /** Grupo já escolhido ao criar pelo botão "+" de um grupo. */
  readonly parent = input<number | null>(null);
  /** Grupos onde o item pode ficar (sem ele mesmo e sem os que estão dentro dele). */
  readonly groups = input<GroupOption[]>([]);
  readonly modules = input<AccessModule[]>([]);
  readonly state = input.required<Signal<FormState>>();
  readonly submitted = output<MenuItemFormValue>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly view = computed(() => this.state()());
  readonly parents = computed<GroupOption[]>(() => [{ id: MENU_ROOT, label: 'Raiz (categoria do menu)' }, ...this.groups()]);
  readonly moduleOptions = computed(() => this.modules().map(module => ({ key: module.key, label: `${module.name} (${module.key})${module.is_active ? '' : ' · inativo'}` })));

  title = '';
  parentId: number = MENU_ROOT;
  link = '';
  module: string | null = null;
  icon = '';
  tags = '';
  order: number | null = null;
  activated = true;

  ngOnInit(): void {
    const record = this.record();
    this.parentId = this.parent() ?? MENU_ROOT;
    if (!record) return;
    this.title = record.title;
    this.parentId = record.parent_id ?? MENU_ROOT;
    this.link = record.link ?? '';
    this.module = record.module_key;
    this.icon = record.icon ?? '';
    this.tags = record.tags ?? '';
    this.order = record.order;
    this.activated = record.activated;
  }

  save(): void {
    const { title, parentId, link, module, icon, tags, order, activated } = this;
    this.submitted.emit({ title, parentId, link, module, icon, tags, order, activated });
  }
}

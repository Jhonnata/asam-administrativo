import { Component, input, output } from '@angular/core';
import { ToggleSwitchComponent } from '@algures/components';
import { tag, ui } from '../../../../shared/ui/tw';
import { PermissionMap } from '../../../auth/models/auth.models';
import { MODULE_FILTERS, moduleIcon } from '../../configs/access.configs';
import { AccessAction, AccessModule } from '../../models/access.models';
import { ModuleFilter, PermissionToggle } from '../../models/permissions-page.models';

/** Um módulo por linha: a chave liga o acesso ("view") e as demais ações são etiquetas liga/desliga. */
@Component({
  selector: 'app-permission-matrix',
  standalone: true,
  imports: [ToggleSwitchComponent],
  templateUrl: './permission-matrix.component.html',
})
export class PermissionMatrixComponent {
  readonly modules = input.required<AccessModule[]>();
  readonly actions = input.required<AccessAction[]>();
  readonly granted = input.required<PermissionMap>();
  /** Diz se a ação pode ser mudada por quem está logado. */
  readonly editable = input.required<(module: string, action: string) => boolean>();
  readonly filter = input<ModuleFilter>('all');
  readonly loading = input(false);

  readonly filterChange = output<ModuleFilter>();
  readonly toggled = output<PermissionToggle>();

  readonly ui = ui;
  readonly tag = tag;
  readonly filters = MODULE_FILTERS;
  readonly iconFor = moduleIcon;

  has(module: string, action: string): boolean { return (this.granted()[module] ?? []).includes(action); }

  /** Ações do módulo além de "view", na ordem do catálogo. */
  extraActions(module: AccessModule): AccessAction[] {
    return this.actions().filter(action => action.key !== 'view' && module.actions.includes(action.key));
  }

  moduleState(module: AccessModule): { label: string; tone: string } {
    const granted = (this.granted()[module.key] ?? []).length;
    if (!granted) return { label: 'Sem acesso', tone: 'n' };
    if (granted >= module.actions.length) return { label: 'Completo', tone: 'g' };
    return { label: granted === 1 ? 'Só consulta' : 'Parcial', tone: 'b' };
  }

  toggle(module: AccessModule, action: string, checked: boolean): void {
    this.toggled.emit({ module, action, checked });
  }
}

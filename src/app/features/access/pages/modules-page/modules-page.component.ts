import { Component, inject } from '@angular/core';
import { AsideService, EAsideCustomSize, SafeHtmlPipe } from '@algures/components';
import { ROW_ICONS } from '../../../../shared/components/row-icons';
import { ui } from '../../../../shared/ui/tw';
import { ActionFormComponent } from '../../components/action-form/action-form.component';
import { ModuleFormComponent } from '../../components/module-form/module-form.component';
import { ModulesTableComponent } from '../../components/modules-table/modules-table.component';
import { AccessModule } from '../../models/access.models';
import { ActionFormValue, ModuleFormValue } from '../../models/modules.models';
import { ModulesStore } from '../../states/modules.store';

/** Catálogo do controle de acesso: módulos (com suas ações) e ações. Não há exclusão, só desativar. */
@Component({
  selector: 'app-modules-page',
  standalone: true,
  imports: [SafeHtmlPipe, ModulesTableComponent],
  providers: [ModulesStore],
  templateUrl: './modules-page.component.html',
})
export class ModulesPageComponent {
  readonly ui = ui;
  readonly icons = ROW_ICONS;
  readonly store = inject(ModulesStore);
  private readonly aside = inject(AsideService);

  constructor() { void this.store.load(); }

  open(record: AccessModule | null): void {
    this.store.resetForm();
    this.aside.open(ModuleFormComponent, {
      inputs: { record, actions: this.store.actions(), state: this.store.form },
      outputs: {
        submitted: (value: ModuleFormValue) => void this.save(record, value),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? `Editar módulo · ${record.name}` : 'Novo módulo',
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `module-${record?.key ?? 'new'}`,
    });
  }

  newAction(): void {
    this.store.resetForm();
    this.aside.open(ActionFormComponent, {
      inputs: { state: this.store.form },
      outputs: {
        submitted: (value: ActionFormValue) => void this.createAction(value),
        cancelled: () => this.aside.close('custom'),
      },
      title: 'Nova ação', target: 'custom', size: EAsideCustomSize.w40, id: 'action-new',
    });
  }

  private async save(record: AccessModule | null, value: ModuleFormValue): Promise<void> {
    if (await this.store.saveModule(record, value)) this.aside.close('custom');
  }

  private async createAction(value: ActionFormValue): Promise<void> {
    if (await this.store.createAction(value)) this.aside.close('custom');
  }
}

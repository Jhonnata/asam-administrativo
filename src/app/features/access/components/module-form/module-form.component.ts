import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { FormState } from '../../../../shared/models/form-state.models';
import { ui } from '../../../../shared/ui/tw';
import { AccessAction, AccessModule } from '../../models/access.models';
import { ModuleFormValue } from '../../models/modules.models';

/** Cria ou altera um módulo. A chave não muda depois de criada; "view" é obrigatória. */
@Component({
  selector: 'app-module-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  templateUrl: './module-form.component.html',
})
export class ModuleFormComponent implements OnInit {
  readonly record = input<AccessModule | null>(null);
  readonly actions = input.required<AccessAction[]>();
  readonly state = input.required<Signal<FormState>>();
  readonly submitted = output<ModuleFormValue>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly view = computed(() => this.state()());

  key = '';
  name = '';
  description = '';
  sortOrder = 0;
  active = true;
  selectedActions: string[] = ['view'];

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.key = record.key;
    this.name = record.name;
    this.description = record.description ?? '';
    this.sortOrder = record.sort_order;
    this.active = record.is_active;
    this.selectedActions = [...record.actions];
  }

  save(): void {
    const { key, name, description, sortOrder, active } = this;
    this.submitted.emit({ key, name, description, sortOrder, active, actions: this.selectedActions });
  }
}

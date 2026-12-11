import { Component, computed, input, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent } from '@algures/components';
import { FormState } from '../../../../shared/models/form-state.models';
import { ui } from '../../../../shared/ui/tw';
import { ActionFormValue } from '../../models/modules.models';

/** Cria uma ação nova (ex.: imprimir), que depois pode ser ligada aos módulos. */
@Component({
  selector: 'app-action-form',
  standalone: true,
  imports: [FormsModule, InputComponent],
  templateUrl: './action-form.component.html',
})
export class ActionFormComponent {
  readonly state = input.required<Signal<FormState>>();
  readonly submitted = output<ActionFormValue>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly view = computed(() => this.state()());

  key = '';
  name = '';
  description = '';

  save(): void {
    const { key, name, description } = this;
    this.submitted.emit({ key, name, description });
  }
}

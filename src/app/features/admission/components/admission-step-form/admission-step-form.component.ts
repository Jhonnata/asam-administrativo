import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, RichTextComponent } from '@algures/components';
import { FormState } from '../../../../shared/models/form-state.models';
import { ui } from '../../../../shared/ui/tw';
import { AdmissionStep, StepFormValue } from '../../models/admission-step-form.models';

/**
 * "Criar Etapa" e "Editar Etapa" do legado: título, ícone, passo (ordem neste processo) e descrição, que vai no
 * e-mail. Título, ícone e descrição pertencem à etapa e valem para todos os processos que a usam.
 */
@Component({
  selector: 'app-admission-step-form',
  standalone: true,
  imports: [FormsModule, InputComponent, RichTextComponent],
  templateUrl: './admission-step-form.component.html',
})
export class AdmissionStepFormComponent implements OnInit {
  readonly ui = ui;
  readonly step = input<AdmissionStep | null>(null);
  readonly nextOrder = input(1);
  readonly state = input.required<Signal<FormState>>();
  readonly submitted = output<StepFormValue>();
  readonly cancelled = output<void>();

  readonly view = computed(() => this.state()());

  name = '';
  icon = '';
  order: number | string = 1;
  description = '';

  ngOnInit(): void {
    const step = this.step();
    this.order = step?.order ?? this.nextOrder();
    if (!step) return;
    this.name = step.name;
    this.icon = step.icon ?? '';
    this.description = step.description ?? '';
  }

  save(): void {
    const { name, icon, description } = this;
    this.submitted.emit({ name, icon, description, order: Number(this.order) });
  }
}

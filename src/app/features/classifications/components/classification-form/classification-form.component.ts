import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, ToggleSwitchComponent } from '@algures/components';
import { AsideFormComponent } from '@shared/components/aside-form/aside-form.component';
import { FormState } from '@shared/models/form-state.models';
import { ui } from '@shared/ui/tw';
import { Classification, ClassificationBody } from '../../models/classification.models';

/** Cadastro e edição (classificação). Só preenche e devolve os campos; quem grava é a página. */
@Component({
  selector: 'app-classification-form',
  standalone: true,
  imports: [AsideFormComponent, FormsModule, InputComponent, ToggleSwitchComponent],
  templateUrl: './classification-form.component.html',
})
export class ClassificationFormComponent implements OnInit {
  readonly record = input<Classification | null>(null);
  /** Andamento; vem como signal porque o painel lateral não atualiza as entradas depois de aberto. */
  readonly state = input.required<Signal<FormState>>();

  readonly submitted = output<ClassificationBody>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';
  readonly view = computed(() => this.state()());

  value = {
    name: '' as string,
    abbreviation: '' as string,
    description: '' as string,
    activated: true as boolean,
  };

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.value = {
      name: String(record.name ?? ''),
      abbreviation: String(record.abbreviation ?? ''),
      description: String(record.description ?? ''),
      activated: Boolean(record.activated ?? true),
    };
  }

  upper(text: string): string {
    return (text ?? '').toLocaleUpperCase('pt-BR');
  }

  valid(): boolean {
    return Boolean(this.value.name.trim()) && Boolean(this.value.abbreviation.trim()) && Boolean(this.value.description.trim());
  }

  save(): void {
    this.submitted.emit({
      name: this.value.name.trim(),
      abbreviation: this.value.abbreviation.trim(),
      description: this.value.description.trim(),
      activated: this.value.activated,
    });
  }
}

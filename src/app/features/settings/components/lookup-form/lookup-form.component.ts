import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, ToggleSwitchComponent } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { LookupConfig, LookupFormState, LookupFormValue, LookupRecord } from '../../models/lookup.models';

/** Formulário de um cadastro auxiliar, aberto no painel lateral. Só devolve os campos; quem grava é a página. */
@Component({
  selector: 'app-lookup-form',
  standalone: true,
  imports: [FormsModule, InputComponent, ToggleSwitchComponent],
  templateUrl: './lookup-form.component.html',
})
export class LookupFormComponent implements OnInit {
  readonly config = input.required<LookupConfig>();
  readonly record = input<LookupRecord | null>(null);
  readonly state = input.required<Signal<LookupFormState>>();

  readonly submitted = output<LookupFormValue>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly view = computed(() => this.state()());

  name = '';
  uuid = '';
  description = '';
  activated = true;

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.name = record.name;
    this.uuid = record.uuid ?? '';
    this.description = record.description ?? '';
    this.activated = record.activated;
  }

  save(): void {
    const { name, uuid, description, activated } = this;
    this.submitted.emit({ name, uuid, description, activated });
  }
}

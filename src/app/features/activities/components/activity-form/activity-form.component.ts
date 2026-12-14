import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, RichTextComponent, ToggleSwitchComponent } from '@algures/components';
import { AsideFormComponent } from '@shared/components/aside-form/aside-form.component';
import { FormState } from '@shared/models/form-state.models';
import { ui } from '@shared/ui/tw';
import { Activity, ActivityBody } from '../../models/activity.models';

/** Cadastro e edição (atividade socioeducativa). Só preenche e devolve os campos; quem grava é a página. */
@Component({
  selector: 'app-activity-form',
  standalone: true,
  imports: [AsideFormComponent, FormsModule, InputComponent, RichTextComponent, ToggleSwitchComponent],
  templateUrl: './activity-form.component.html',
})
export class ActivityFormComponent implements OnInit {
  readonly record = input<Activity | null>(null);
  /** Andamento; vem como signal porque o painel lateral não atualiza as entradas depois de aberto. */
  readonly state = input.required<Signal<FormState>>();

  readonly submitted = output<ActivityBody>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';
  readonly view = computed(() => this.state()());

  value = {
    name: '' as string,
    description: '' as string,
    activated: true as boolean,
  };

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.value = {
      name: String(record.name ?? ''),
      description: String(record.description ?? ''),
      activated: Boolean(record.activated ?? true),
    };
  }

  valid(): boolean {
    return Boolean(this.value.name.trim());
  }

  save(): void {
    this.submitted.emit({
      name: this.value.name.trim(),
      description: this.value.description.trim() || null,
      activated: this.value.activated,
    });
  }
}

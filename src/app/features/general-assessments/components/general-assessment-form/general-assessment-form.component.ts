import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, RichTextComponent, ToggleSwitchComponent } from '@algures/components';
import { AsideFormComponent } from '@shared/components/aside-form/aside-form.component';
import { FormState } from '@shared/models/form-state.models';
import { ui } from '@shared/ui/tw';
import { GeneralAssessment, GeneralAssessmentBody } from '../../models/general-assessment.models';

/** Cadastro e edição (avaliação). Só preenche e devolve os campos; quem grava é a página. */
@Component({
  selector: 'app-general-assessment-form',
  standalone: true,
  imports: [AsideFormComponent, FormsModule, InputComponent, RichTextComponent, ToggleSwitchComponent],
  templateUrl: './general-assessment-form.component.html',
})
export class GeneralAssessmentFormComponent implements OnInit {
  readonly record = input<GeneralAssessment | null>(null);
  /** Andamento; vem como signal porque o painel lateral não atualiza as entradas depois de aberto. */
  readonly state = input.required<Signal<FormState>>();

  readonly submitted = output<GeneralAssessmentBody>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';
  readonly view = computed(() => this.state()());

  value = {
    name: '' as string,
    description: '' as string,
    grade: null as number | string | null,
    multiple_choice: false as boolean,
    published: false as boolean,
    activated: true as boolean,
  };

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.value = {
      name: String(record.name ?? ''),
      description: String(record.description ?? ''),
      grade: record.grade ?? null,
      multiple_choice: Boolean(record.multiple_choice),
      published: Boolean(record.published),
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
      grade: this.value.grade === '' || this.value.grade === null ? null : Number(this.value.grade),
      multiple_choice: this.value.multiple_choice,
      published: this.value.published,
      activated: this.value.activated,
    });
  }
}

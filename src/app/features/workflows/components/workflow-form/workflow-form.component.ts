import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, RichTextComponent, SelectBox } from '@algures/components';
import { AsideFormComponent } from '@shared/components/aside-form/aside-form.component';

import { FormState } from '@shared/models/form-state.models';
import { ui } from '@shared/ui/tw';
import { Workflow, WorkflowBody } from '../../models/workflow.models';
import { WORKFLOW_STATUS_OPTIONS } from '../../configs/workflow.configs';
/** Cadastro e edição (fluxo de trabalho). Só preenche e devolve os campos; quem grava é a página. */
@Component({
  selector: 'app-workflow-form',
  standalone: true,
  imports: [AsideFormComponent, FormsModule, InputComponent, RichTextComponent, SelectBox],
  templateUrl: './workflow-form.component.html',
})
export class WorkflowFormComponent implements OnInit {
  readonly record = input<Workflow | null>(null);
  /** Andamento; vem como signal porque o painel lateral não atualiza as entradas depois de aberto. */
  readonly state = input.required<Signal<FormState>>();

  readonly submitted = output<WorkflowBody>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';
  readonly view = computed(() => this.state()());
  readonly statuses = WORKFLOW_STATUS_OPTIONS;

  value = {
    name: '' as string,
    description: '' as string,
    status: 'draft' as string | number | null,
  };

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.value = {
      name: String(record.name ?? ''),
      description: String(record.description ?? ''),
      status: record.status ?? null,
    };
  }

  valid(): boolean {
    return Boolean(this.value.name.trim());
  }

  save(): void {
    this.submitted.emit({
      name: this.value.name.trim(),
      description: this.value.description.trim() || null,
      status: this.value.status === '' ? null : this.value.status,
    } as WorkflowBody);
  }
}

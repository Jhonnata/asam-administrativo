import { Component, effect, inject, input, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, EAsideCustomSize, InputComponent, SelectBox } from '@algures/components';
import { SafeHtmlPipe } from '../../../../shared/pipes/safe-html.pipe';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { ui } from '../../../../shared/ui/tw';
import { CrudRow } from '../../../crud/models/crud.models';
import { AdmissionStep, StepFormValue } from '../../models/admission-step-form.models';
import { AdmissionStepsStore } from '../../states/admission-steps.store';
import { AdmissionStepFormComponent } from '../admission-step-form/admission-step-form.component';

/**
 * Etapas de um processo de admissão como na linha expandida do legado: um cartão por etapa ("Nº Etapa: nome" e a
 * descrição) com Editar e Remover; "Adicionar etapa" cria uma etapa nova; e uma etapa já existente se inclui pela
 * busca, informando o passo.
 *
 * É uma aba aberta pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-admission-steps',
  standalone: true,
  imports: [FormsModule, SelectBox, InputComponent, SafeHtmlPipe],
  providers: [AdmissionStepsStore],
  templateUrl: './admission-steps.component.html',
})
export class AdmissionStepsComponent {
  readonly ui = ui;
  readonly id = input.required<string>();
  readonly record = input<CrudRow | null>(null);

  private readonly store = inject(AdmissionStepsStore);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);

  readonly steps = this.store.steps;
  readonly choice = this.store.choice;
  readonly choiceOrder = this.store.choiceOrder;
  readonly busy = this.store.busy;
  readonly error = this.store.error;
  readonly notice = this.store.notice;
  readonly canEdit = this.store.canEdit;
  readonly available = this.store.available;
  readonly choose = this.store.choose;
  readonly setChoiceOrder = this.store.setChoiceOrder;

  constructor() {
    effect(() => {
      const record = this.record();
      const id = this.id();
      untracked(() => {
        this.store.setProcess(id);
        this.store.show((record?.['steps'] ?? []) as AdmissionStep[]);
      });
    });
    void this.store.loadCatalog();
  }

  openForm(step: AdmissionStep | null): void {
    this.store.resetForm();
    this.aside.open(AdmissionStepFormComponent, {
      inputs: { step, nextOrder: this.store.nextOrder(), state: this.store.form },
      outputs: {
        submitted: (value: StepFormValue) => void this.save(step, value),
        cancelled: () => this.aside.close('custom'),
      },
      title: step ? 'Editar etapa' : 'Criar etapa',
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `admission-step-${step?.step_id ?? 'new'}`,
    });
  }

  async add(): Promise<void> {
    this.sync(await this.store.add());
  }

  async remove(step: AdmissionStep): Promise<void> {
    if (!await this.confirm.ask({ title: 'Remover etapa', message: `Remover a etapa "${step.name}" do processo?`, confirmLabel: 'Remover', danger: true })) return;
    this.sync(await this.store.remove(step));
  }

  private async save(step: AdmissionStep | null, value: StepFormValue): Promise<void> {
    const steps = await this.store.save(step, value);
    if (!steps) return;
    this.sync(steps);
    this.aside.close('custom');
  }

  /** O cabeçalho do detalhe conta as etapas do registro: mantém a contagem em dia sem recarregar a página. */
  private sync(steps: AdmissionStep[] | null): void {
    const record = this.record();
    if (record && steps) record['steps'] = steps;
  }
}

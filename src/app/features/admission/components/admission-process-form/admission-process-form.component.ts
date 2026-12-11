import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, ToggleSwitchComponent, RichTextComponent } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/models/crud.models';
import { DraftStep } from '../../models/admission-process-form.models';
import { AdmissionProcessFormStore } from '../../states/admission-process-form.store';

/**
 * Cadastro do processo de admissão como no legado: título e descrição (editor) e, na criação, as etapas
 * ("Add Passo": título, ícone e descrição de cada uma, na ordem em que aparecem). Na edição só título,
 * descrição e situação; as etapas se mudam na aba Etapas do processo.
 *
 * É aberto pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-admission-process-form',
  standalone: true,
  imports: [FormsModule, InputComponent, ToggleSwitchComponent, RichTextComponent],
  providers: [AdmissionProcessFormStore],
  templateUrl: './admission-process-form.component.html',
})
export class AdmissionProcessFormComponent implements OnInit {
  readonly ui = ui;
  readonly caption = 'mb-1 block text-[11px] font-semibold uppercase tracking-[.04em] text-ink-3';

  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly store = inject(AdmissionProcessFormStore);
  private readonly aside = inject(AsideService);

  name = '';
  description = '';
  activated = true;
  readonly steps = signal<DraftStep[]>([{ name: '', icon: '', description: '' }]);
  readonly saving = computed(() => this.store.form().saving);
  readonly error = computed(() => this.store.form().error);
  readonly errors = computed(() => this.store.form().errors);
  readonly clearError = this.store.clearError;

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.name = String(record['name'] ?? '');
    this.description = String(record['description'] ?? '');
    this.activated = record['activated'] !== false;
  }

  addStep(): void {
    this.steps.update(steps => [...steps, { name: '', icon: '', description: '' }]);
  }

  removeStep(index: number): void {
    this.steps.update(steps => steps.filter((_, i) => i !== index));
  }

  patch(index: number, key: keyof DraftStep, value: string): void {
    this.steps.update(steps => steps.map((step, i) => (i === index ? { ...step, [key]: value ?? '' } : step)));
    if (key === 'name') this.clearError(`steps.${index}.name`);
  }

  async save(): Promise<void> {
    const record = this.record();
    const problems: Record<string, string> = {};
    if (!this.name.trim()) problems['name'] = 'Você deve informar um título.';
    if (!this.plain(this.description)) problems['description'] = 'Informe uma breve descrição.';
    if (!record) {
      if (!this.steps().length) problems['steps'] = 'Adicione ao menos uma etapa.';
      this.steps().forEach((step, index) => { if (!step.name.trim()) problems[`steps.${index}.name`] = 'Informe o título da etapa.'; });
    }
    this.store.setErrors(problems);
    if (Object.keys(problems).length) return;

    const body: Record<string, unknown> = { name: this.name.trim(), description: this.description };
    const result = await this.store.save(record?.['id'] ?? null, record
      ? { ...body, activated: this.activated }
      : { ...body, steps: this.steps().map((step, index) => ({ name: step.name.trim(), icon: step.icon.trim() || null, description: step.description || null, order: index + 1 })) });
    if (!result) return;
    this.saved.emit(result as CrudRow);
    this.close();
  }

  close(): void { this.aside.close('custom'); }

  private plain(html: string): string {
    return html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
  }
}

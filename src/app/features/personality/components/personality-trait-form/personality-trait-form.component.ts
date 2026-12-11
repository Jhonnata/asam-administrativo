import { Component, computed, inject, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { FloatingTextareaComponent } from '../../../../shared/components/floating-textarea/floating-textarea.component';
import { RecordFormStore } from '../../../../shared/states/record-form.store';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/models/crud.models';
import { BIG_FIVE_TRAITS, TRAIT_OPTIONS, traitLabel } from '../../configs/personality-traits.configs';

/**
 * "Adicionar Mensagem" / "Editar Mensagem" do legado: o fator, a faixa de pontuação em que a mensagem aparece
 * (Big Five de 0 a 5; DISC e MBTI de 0 a 100) e o texto. A descrição gravada é o nome do fator, como no legado.
 *
 * É aberto pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-personality-trait-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, FloatingTextareaComponent],
  providers: [RecordFormStore],
  templateUrl: './personality-trait-form.component.html',
})
export class PersonalityTraitFormComponent implements OnInit {
  readonly ui = ui;
  readonly traits = TRAIT_OPTIONS;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly store = inject(RecordFormStore);
  private readonly aside = inject(AsideService);

  trait: string | null = null;
  min = '';
  max = '';
  message = '';
  activated = true;
  readonly saving = computed(() => this.store.form().saving);
  readonly error = computed(() => this.store.form().error);
  readonly errors = computed(() => this.store.form().errors);

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.trait = (record['trait'] as string | null) ?? null;
    this.min = String(record['min_score'] ?? '');
    this.max = String(record['max_score'] ?? '');
    this.message = String(record['message'] ?? '');
    this.activated = record['activated'] !== false;
  }

  clear(key: string): void { this.store.clearError(key); }

  private score(value: string, empty: string, limit: number): string | null {
    const text = String(value ?? '').trim();
    if (!text) return empty;
    if (!/^\d+$/.test(text)) return 'O valor deve ser um número inteiro';
    if (Number(text) > limit) return `O valor deve estar entre 0 e ${limit}`;
    return null;
  }

  private problems(): Record<string, string> {
    const problems: Record<string, string> = {};
    if (!this.trait) problems['trait'] = 'Informe o tipo';
    if (!this.message.trim()) problems['message'] = 'Informe a mensagem';
    else if (this.message.trim().length > 255) problems['message'] = 'A mensagem pode ter até 255 caracteres.';
    const limit = this.trait && BIG_FIVE_TRAITS.includes(this.trait) ? 5 : 100;
    const min = this.score(this.min, 'Informe o valor mínimo', limit);
    const max = this.score(this.max, 'Informe o valor máximo', limit);
    if (min) problems['min_score'] = min;
    if (max) problems['max_score'] = max;
    if (!min && !max && Number(this.min) > Number(this.max)) problems['max_score'] = 'O máximo não pode ser menor que o mínimo.';
    return problems;
  }

  async save(): Promise<void> {
    const problems = this.problems();
    this.store.setErrors(problems);
    if (Object.keys(problems).length) return;

    const record = this.record();
    const unchanged = record && record['trait'] === this.trait && record['description'];
    const body = {
      trait: this.trait,
      description: unchanged ? record['description'] : traitLabel(this.trait),
      min_score: Number(this.min),
      max_score: Number(this.max),
      message: this.message.trim(),
    };
    const result = await this.store.save('personality-traits', record?.['id'] ?? null, record ? { ...body, activated: this.activated } : body);
    if (!result) return;
    this.saved.emit(result as CrudRow);
    this.close();
  }

  close(): void { this.aside.close('custom'); }
}

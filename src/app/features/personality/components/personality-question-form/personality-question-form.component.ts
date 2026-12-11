import { ChangeDetectorRef, Component, computed, inject, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/models/crud.models';
import { AGREEMENT_SCALE, BIG_FIVE_FACTORS, DISC_INPUTS, MBTI_FACTORS, PERSONALITY_TYPES } from '../../configs/personality-traits.configs';
import { AlternativeBody } from '../../models/personality-question-form.models';
import { PersonalityQuestionFormStore } from '../../states/personality-question-form.store';

/**
 * "Cadastrar Questão" / "Editar Questão" do Teste de Personalidade do legado.
 * DISC: quatro palavras, uma por fator (D, I, S, C). Big Five e MBTI: o fator da questão e a escala fixa
 * "Discordo totalmente" … "Concordo totalmente" (1 a 5). Na edição o tipo não muda.
 *
 * É aberto pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-personality-question-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  providers: [PersonalityQuestionFormStore],
  templateUrl: './personality-question-form.component.html',
})
export class PersonalityQuestionFormComponent implements OnInit {
  readonly ui = ui;
  readonly types = PERSONALITY_TYPES;
  readonly disc = DISC_INPUTS;
  readonly bigFive = BIG_FIVE_FACTORS;
  readonly mbti = MBTI_FACTORS;
  readonly scale = AGREEMENT_SCALE;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly store = inject(PersonalityQuestionFormStore);
  private readonly aside = inject(AsideService);
  private readonly changes = inject(ChangeDetectorRef);
  private lastType: string | null = null;

  description = '';
  type: string | null = null;
  factor: string | null = null;
  words = ['', '', '', ''];
  activated = true;
  readonly saving = computed(() => this.store.form().saving);
  readonly error = computed(() => this.store.form().error ?? this.store.loadError());
  readonly errors = computed(() => this.store.form().errors);

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.description = String(record['description'] ?? '');
    this.type = (record['type'] as string | null) ?? null;
    this.lastType = this.type;
    this.activated = record['activated'] !== false;
    void this.loadAlternatives(record['id'] as number);
  }

  locked(): boolean { return this.record()?.['locked'] === true; }

  changeType(): void {
    if (this.type === this.lastType) return;
    this.lastType = this.type;
    this.clear('type');
    this.clear('alternatives');
    this.factor = null;
    this.words = ['', '', '', ''];
  }

  clear(key: string): void { this.store.clearError(key); }

  private async loadAlternatives(id: number): Promise<void> {
    const current = await this.store.loadAlternatives(id);
    if (!current) return;
    if (this.type === 'DISC') this.words = DISC_INPUTS.map(item => current.find(alternative => alternative.trait === item.trait)?.text ?? '');
    else this.factor = current[0]?.trait ?? null;
    this.changes.markForCheck();
  }

  /** As alternativas do formulário, na ordem do legado. */
  private alternatives(): AlternativeBody[] {
    if (this.type === 'DISC') return DISC_INPUTS.map((item, index) => ({ text: this.words[index].trim(), trait: item.trait, score: item.score }));
    return AGREEMENT_SCALE.map(option => ({ text: option.text, score: option.score, trait: this.factor ?? '' }));
  }

  private problems(): Record<string, string> {
    const problems: Record<string, string> = {};
    if (!this.description.trim()) problems['description'] = 'Informe a questão';
    if (!this.type) problems['type'] = 'Selecione o tipo do teste';
    else if (this.type === 'DISC' && this.words.some(word => !word.trim())) problems['alternatives'] = 'Informe as quatro palavras (uma para cada fator).';
    else if (this.type !== 'DISC' && !this.factor) problems['alternatives'] = 'Selecione o fator de personalidade.';
    return problems;
  }

  async save(): Promise<void> {
    const problems = this.problems();
    this.store.setErrors(problems);
    if (Object.keys(problems).length) return;

    const record = this.record();
    const result = record
      ? await this.store.update(record['id'] as number, { description: this.description.trim(), activated: this.activated }, this.locked() ? null : this.alternatives(), this.type === 'DISC')
      : await this.store.create({ description: this.description.trim(), type: this.type, alternatives: this.alternatives() });
    if (!result) return;
    this.saved.emit(result as CrudRow);
    this.close();
  }

  close(): void { this.aside.close('custom'); }
}

import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { FloatingTextareaComponent } from '../../../../shared/components/floating-textarea/floating-textarea.component';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/models/crud.models';
import { PERSONALITY_TYPES } from '../../configs/personality-traits.configs';
import { DraftQuestion } from '../../models/personality-test-form.models';
import { PersonalityTestFormStore } from '../../states/personality-test-form.store';

/**
 * "Adicionar Teste de Personalidade" do legado: título, tipo e descrição; na criação, as questões do tipo
 * escolhido entram na ordem da lista ("Adicionar Questão"). Trocar o tipo limpa a lista.
 * Na edição ("Atualizar Teste de Personalidade") só os dados do teste; as questões ficam no painel "Questões".
 *
 * É aberto pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-personality-test-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, FloatingTextareaComponent],
  providers: [PersonalityTestFormStore],
  templateUrl: './personality-test-form.component.html',
})
export class PersonalityTestFormComponent implements OnInit {
  readonly ui = ui;
  readonly types = PERSONALITY_TYPES;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly store = inject(PersonalityTestFormStore);
  private readonly aside = inject(AsideService);
  private nextKey = 1;
  private lastType: string | null = null;

  name = '';
  type: string | null = null;
  description = '';
  published = false;
  activated = true;
  readonly questions = signal<DraftQuestion[]>([]);
  readonly options = this.store.options;
  readonly saving = computed(() => this.store.form().saving);
  readonly error = computed(() => this.store.form().error ?? this.store.loadError());
  readonly errors = computed(() => this.store.form().errors);

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.name = String(record['name'] ?? '');
    this.type = (record['type'] as string | null) ?? null;
    this.lastType = this.type;
    this.description = String(record['description'] ?? '');
    this.published = record['published'] === true;
    this.activated = record['activated'] !== false;
  }

  clear(key: string): void { this.store.clearError(key); }

  changeType(): void {
    if (this.type === this.lastType) return;
    this.lastType = this.type;
    this.clear('type');
    if (this.record()) return;
    this.questions.set([]);
    void this.store.loadOptions(this.type);
  }

  addQuestion(): void {
    if (!this.type) {
      this.store.setErrors({ ...this.errors(), questions: 'Você deve selecionar o tipo do teste.' });
      return;
    }
    this.clear('questions');
    this.questions.update(list => [...list, { key: this.nextKey++, questionId: null }]);
  }

  removeQuestion(index: number): void {
    this.questions.update(list => list.filter((_, position) => position !== index));
  }

  private problems(): Record<string, string> {
    const problems: Record<string, string> = {};
    if (!this.name.trim()) problems['name'] = 'Informe o título do teste.';
    if (!this.type) problems['type'] = 'Você deve selecionar o tipo do teste.';
    if (!this.record()) {
      const chosen = this.questions().map(item => item.questionId);
      if (chosen.some(id => !id)) problems['questions'] = 'Informe a questão';
      else if (new Set(chosen).size !== chosen.length) problems['questions'] = 'A mesma questão foi escolhida mais de uma vez.';
    }
    return problems;
  }

  async save(): Promise<void> {
    const problems = this.problems();
    this.store.setErrors(problems);
    if (Object.keys(problems).length) return;

    const record = this.record();
    const body: Record<string, unknown> = { name: this.name.trim(), type: this.type, description: this.description.trim() || null };
    const result = await this.store.save(record?.['id'] ?? null, record
      ? { ...body, published: this.published, activated: this.activated }
      : { ...body, questions: this.questions().map((item, index) => ({ question_id: item.questionId, order: index + 1 })) });
    if (!result) return;
    this.saved.emit(result as CrudRow);
    this.close();
  }

  close(): void { this.aside.close('custom'); }
}

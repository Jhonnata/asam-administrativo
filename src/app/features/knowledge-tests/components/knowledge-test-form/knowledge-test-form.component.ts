import { ChangeDetectorRef, Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent, RichTextComponent } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/models/crud.models';
import { decimal, decimalText, timeProblem } from '../../knowledge-test.utils';
import { DraftQuestion } from '../../models/knowledge-test-form.models';
import { KnowledgeTestFormStore } from '../../states/knowledge-test-form.store';

/**
 * "Cadastrar Teste" do legado (modal grande): título, pontuação (soma das questões), tempo limite, publicado e descrição;
 * na criação, "Adicionar Questão" monta a lista com pontuação, tempo e publicação de cada questão, na ordem da lista.
 * "Atualizar Teste de Conhecimento": os mesmos dados, sem as questões (elas ficam no painel "Questões").
 *
 * É aberto pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-knowledge-test-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, RichTextComponent],
  providers: [KnowledgeTestFormStore],
  templateUrl: './knowledge-test-form.component.html',
})
export class KnowledgeTestFormComponent implements OnInit {
  readonly ui = ui;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly store = inject(KnowledgeTestFormStore);
  private readonly aside = inject(AsideService);
  private readonly changes = inject(ChangeDetectorRef);
  private nextKey = 1;

  name = '';
  score = '';
  timeout = '';
  published = false;
  description = '';
  readonly questions = signal<DraftQuestion[]>([]);
  readonly options = this.store.options;
  readonly saving = computed(() => this.store.form().saving);
  readonly error = computed(() => this.store.form().error ?? this.store.loadError());
  readonly errors = computed(() => this.store.form().errors);

  ngOnInit(): void {
    const record = this.record();
    if (!record) {
      void this.store.loadOptions();
      return;
    }
    this.name = String(record['name'] ?? '');
    this.score = decimalText(record['score']);
    this.timeout = String(record['timeout'] ?? '');
    this.published = record['published'] === true;
    this.description = String(record['description'] ?? '');
  }

  clear(key: string): void { this.store.clearError(key); }

  addQuestion(): void {
    this.clear('questions');
    this.questions.update(list => [...list, { key: this.nextKey++, questionId: null, score: '', timeout: '', published: true }]);
  }

  removeQuestion(index: number): void {
    this.questions.update(list => list.filter((_, position) => position !== index));
    this.sumScores();
  }

  /** Como o legado: a pontuação do teste passa a ser a soma das pontuações das questões. */
  sumScores(): void {
    this.clear('questions');
    const scores = this.questions().map(item => decimal(item.score));
    if (!scores.some(value => value !== null)) return;
    const total = Math.round(scores.reduce<number>((sum, value) => sum + (value ?? 0), 0) * 100) / 100;
    this.score = decimalText(total);
    this.clear('score');
    this.changes.markForCheck();
  }

  private problems(): Record<string, string> {
    const problems: Record<string, string> = {};
    if (!this.name.trim()) problems['name'] = 'Você deve informar o título.';
    if (!this.score.trim()) problems['score'] = 'Você deve informar a pontuação.';
    else if (decimal(this.score) === null) problems['score'] = 'Informe a pontuação com um número (ex.: 2,5).';
    const time = timeProblem(this.timeout);
    if (time) problems['timeout'] = time;
    if (!this.description.replace(/<[^>]*>|&nbsp;/g, '').trim()) problems['description'] = 'Informe a descrição do teste.';
    if (!this.record()) {
      const list = this.questions();
      const chosen = list.map(item => item.questionId);
      if (chosen.some(id => !id)) problems['questions'] = 'Informe a questão';
      else if (new Set(chosen).size !== chosen.length) problems['questions'] = 'A mesma questão foi escolhida mais de uma vez.';
      else if (list.some(item => !(Number(decimal(item.score)) > 0))) problems['questions'] = 'Informe a pontuação de cada questão (maior que zero).';
      else if (list.some(item => timeProblem(item.timeout))) problems['questions'] = 'Informe o tempo das questões no formato 00:05:00.';
    }
    return problems;
  }

  async save(): Promise<void> {
    const problems = this.problems();
    this.store.setErrors(problems);
    if (Object.keys(problems).length) return;

    const record = this.record();
    const body: Record<string, unknown> = {
      name: this.name.trim(), score: decimal(this.score), timeout: this.timeout.trim() || null, published: this.published, description: this.description,
    };
    const result = await this.store.save(record?.['id'] ?? null, record ? body : {
      ...body,
      questions: this.questions().map((item, index) => ({ question_id: item.questionId, score: decimal(item.score), timeout: item.timeout.trim() || null, published: item.published, order: index })),
    });
    if (!result) return;
    this.saved.emit(result as CrudRow);
    this.close();
  }

  close(): void { this.aside.close('custom'); }
}

import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { MarkdownEditorComponent } from '../../../../shared/components/markdown/markdown-editor.component';
import { RecordFormStore } from '../../../../shared/states/record-form.store';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/models/crud.models';
import { QUESTION_STYLES } from '../../question-styles';
import { DraftAlternative } from '../../models/question-form.models';

const CAPTION = 'mb-1 block text-[10px] font-semibold uppercase tracking-[.045em] text-ink-3';

/**
 * "Cadastrar Questão" / "Editar Questão" do legado: título, nota, estilo e o conteúdo em Markdown.
 * Na criação, as alternativas (conteúdo em Markdown e se é a correta) vão junto, na ordem em que aparecem.
 * "Múltipla escolha" não é mais escolhida à mão: a v2 deduz do estilo (questão aberta não tem alternativas).
 *
 * É aberto pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-question-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, MarkdownEditorComponent],
  providers: [RecordFormStore],
  templateUrl: './question-form.component.html',
})
export class QuestionFormComponent implements OnInit {
  readonly ui = ui;
  readonly CAPTION = CAPTION;
  readonly styles = QUESTION_STYLES;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly store = inject(RecordFormStore);
  private readonly aside = inject(AsideService);
  private nextKey = 1;

  name = '';
  grade = '';
  style: string | null = 'radio';
  description = '';
  activated = true;
  readonly alternatives = signal<DraftAlternative[]>([]);
  readonly saving = computed(() => this.store.form().saving);
  readonly error = computed(() => this.store.form().error);
  readonly errors = computed(() => this.store.form().errors);

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.name = String(record['name'] ?? '');
    this.grade = record['grade'] === null || record['grade'] === undefined ? '0' : String(record['grade']);
    this.style = (record['style'] as string | null) ?? null;
    this.description = String(record['description'] ?? '');
    this.activated = record['activated'] !== false;
  }

  clear(key: string): void { this.store.clearError(key); }

  addAlternative(): void {
    this.alternatives.update(list => [...list, { key: this.nextKey++, description: '', correct: false }]);
    this.clear('alternatives');
  }

  removeAlternative(index: number): void {
    this.alternatives.update(list => list.filter((_, position) => position !== index));
  }

  private problems(): Record<string, string> {
    const problems: Record<string, string> = {};
    if (!this.name.trim()) problems['name'] = 'Você deve informar o título.';
    if (!this.style) problems['style'] = 'Informe o estilo da questão.';
    if (!this.description.trim()) problems['description'] = 'Informe o conteúdo da questão';
    const grade = String(this.grade ?? '').trim().replace(',', '.');
    if (grade && !/^\d+(\.\d+)?$/.test(grade)) problems['grade'] = 'Informe a nota com números (ex.: 5.3).';
    if (!this.record() && this.style !== 'textarea') {
      const list = this.alternatives();
      if (list.some(item => !item.description.trim())) problems['alternatives'] = 'Informe a descrição de todas as alternativas.';
      else if (this.style === 'radio' && list.filter(item => item.correct).length > 1) problems['alternatives'] = 'Múltipla escolha (1) tem uma só alternativa correta.';
    }
    return problems;
  }

  async save(): Promise<void> {
    const problems = this.problems();
    this.store.setErrors(problems);
    if (Object.keys(problems).length) return;

    const record = this.record();
    const grade = String(this.grade ?? '').trim().replace(',', '.');
    const body: Record<string, unknown> = { name: this.name.trim(), style: this.style, description: this.description, grade: grade === '' ? null : Number(grade) };
    const alternatives = record || this.style === 'textarea' ? [] : this.alternatives().map((item, index) => ({ description: item.description, is_correct: item.correct, order: index + 1 }));
    const result = await this.store.save('questions', record?.['id'] ?? null, record ? { ...body, activated: this.activated } : alternatives.length ? { ...body, alternatives } : body);
    if (!result) return;
    this.saved.emit(result as CrudRow);
    this.close();
  }

  close(): void { this.aside.close('custom'); }
}

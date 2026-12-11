import { ChangeDetectorRef, Component, computed, inject, input, OnInit, output, signal, TemplateRef, ViewContainerRef } from '@angular/core';
import { TemplateAside } from '../../../../shared/services/template-aside';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudTableComponent } from '../../../crud/components/crud-table/crud-table.component';
import { CrudRow } from '../../../crud/models/crud.models';
import { KNOWLEDGE_TEST_QUESTIONS } from '../../configs/knowledge-tests.configs';
import { decimal, timeProblem } from '../../knowledge-test.utils';
import { KnowledgeTestQuestionsStore } from '../../states/knowledge-test-questions.store';

/**
 * Painel "Questões" de um teste de conhecimento: "Adicionar Questão" (questão, ordem, pontuação, tempo, publicar) e a tabela.
 *
 * É um painel do motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-knowledge-test-questions',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, CrudTableComponent],
  providers: [KnowledgeTestQuestionsStore],
  templateUrl: './knowledge-test-questions.component.html',
})
export class KnowledgeTestQuestionsComponent implements OnInit {
  readonly ui = ui;
  readonly table = KNOWLEDGE_TEST_QUESTIONS;
  readonly row = input.required<CrudRow>();
  readonly changed = output<void>();

  private readonly panels = inject(TemplateAside);
  private readonly panelView = inject(ViewContainerRef);
  private closePanel: (() => void) | null = null;
  private readonly store = inject(KnowledgeTestQuestionsStore);
  private readonly auth = inject(AuthStore);
  private readonly changes = inject(ChangeDetectorRef);

  readonly options = this.store.options;
  readonly version = this.store.version;
  readonly saving = this.store.saving;
  readonly error = this.store.error;
  readonly notice = this.store.notice;
  readonly problem = signal<string | null>(null);
  readonly canUpdate = computed(() => this.auth.can()('assessments', 'update'));

  questionId: number | null = null;
  order: string | number = '';
  score = '';
  timeout = '';
  published = true;

  get id(): number { return this.row()['id'] as number; }

  ngOnInit(): void { void this.store.loadOptions(); }

  private check(): string | null {
    if (!this.questionId) return 'Informe a questão';
    const order = String(this.order ?? '').trim();
    if (order && !/^\d+$/.test(order)) return 'Informe a ordem com um número inteiro.';
    if (!(Number(decimal(this.score)) > 0)) return 'Informe a pontuação da questão (maior que zero).';
    return timeProblem(this.timeout);
  }

  async add(): Promise<void> {
    const problem = this.check();
    this.problem.set(problem);
    if (problem) return;
    const order = String(this.order ?? '').trim();
    const ok = await this.store.add(this.id, {
      question_id: this.questionId, score: decimal(this.score), published: this.published,
      ...(order ? { order: Number(order) } : {}), ...(this.timeout.trim() ? { timeout: this.timeout.trim() } : {}),
    });
    if (!ok) return;
    this.questionId = null;
    this.order = '';
    this.score = '';
    this.timeout = '';
    this.published = true;
    this.closePanel?.();
    this.changed.emit();
    this.changes.markForCheck();
  }

  openForm(panel: TemplateRef<unknown>): void {
    this.problem.set(null);
    this.closePanel = this.panels.open(panel, this.panelView, 'Adicionar questão');
  }
}

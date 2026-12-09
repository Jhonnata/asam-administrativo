import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudTableComponent } from '../../../crud/components/crud-table/crud-table.component';
import { CrudConfig, CrudOption, CrudRow } from '../../../crud/crud.models';
import { decimal, knowledgeQuestionOptions, timeProblem } from '../knowledge-test-form/knowledge-test-form.component';

/** Tabela do painel "Questões" do legado: ordem, pontuação e temporizador editáveis na linha, "Publicado?" no switch. */
export const KNOWLEDGE_TEST_QUESTIONS: CrudConfig = {
  resource: 'knowledge-tests/:id/questions', module: 'assessments', tableKey: 'admin-knowledge-test-questions-v2', singular: 'questão do teste', plural: 'Questões do teste', feminine: true,
  status: false, hardDelete: true, noCreate: true, noEdit: true, idKey: 'question_id', rowName: row => String(row['name'] ?? ''),
  columns: [
    { key: 'name', label: 'Questão', minWidth: 280 },
    { key: 'order', label: 'Ordem', width: '90px', align: 'center', inline: true },
    { key: 'score', label: 'Pontuação', width: '110px', align: 'center', inline: true },
    { key: 'timeout', label: 'Temporizador', width: '120px', align: 'center', inline: true },
    { key: 'published', label: 'Publicado?', width: '110px', align: 'center', inline: 'switch' },
  ],
  fields: [],
};

/** Painel "Questões" de um teste de conhecimento: "Adicionar Questão" (questão, ordem, pontuação, tempo, publicar) e a tabela. */
@Component({
  selector: 'app-knowledge-test-questions',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, CrudTableComponent],
  template: `
    <div class="grid content-start gap-4 p-4" data-testid="knowledge-test-questions-panel">
      @if (error()) {<div [class]="ui.formError" role="alert" data-testid="test-questions-error">{{ error() }}</div>}
      @if (notice()) {<div [class]="ui.notice" role="status">{{ notice() }}</div>}
      @if (row()['summary']?.locked) {<div class="rounded-[8px] border border-warn/40 bg-warn-bg px-3 py-2 text-[12px] text-ink" role="status">O teste já foi respondido: pontuação, tempo e questões não podem mudar.</div>}
      @if (canUpdate()) {
        <form class="flex flex-wrap items-start gap-2" (ngSubmit)="add()" data-testid="add-test-question-form" novalidate>
          <div class="w-full min-w-0">
            <alg-select-box mode="floating-label" label="Questão *" placeholder="Selecione..." dropdown-parent="body" [filter]="true" [data]="options()" field-value="id" field-text="text"
                            name="question" [(ngModel)]="questionId" (ngModelChange)="problem.set(null)" data-testid="test-question-select" />
          </div>
          <div class="w-[90px]"><alg-input mode="floating-label" label="Ordem" type="number" min="0" max="1000" name="order" placeholder="1" [(ngModel)]="order" data-testid="test-question-order" /></div>
          <div class="w-[110px]"><alg-input mode="floating-label" label="Pontuação" inputmode="decimal" name="score" placeholder="Ex.: 2,5" autocomplete="off" [(ngModel)]="score" data-testid="test-question-score" /></div>
          <div class="w-[120px]"><alg-input mode="floating-label" label="Tempo Limite" name="timeout" placeholder="00:05:00" maxlength="8" autocomplete="off" [(ngModel)]="timeout" data-testid="test-question-timeout" /></div>
          <div class="pt-2"><alg-toggle-switch label="Publicar?" name="published" [(ngModel)]="published" data-testid="test-question-published" /></div>
          <button type="submit" [class]="ui.btnPrimary + ' ml-auto'" [disabled]="saving()" data-testid="test-question-add"><i class="pli-add" aria-hidden="true"></i> Adicionar Questão</button>
          @if (problem()) {<div [class]="ui.fieldError + ' w-full'" data-testid="test-question-problem">{{ problem() }}</div>}
        </form>
      }
      @for (version of [version()]; track version) {
        <app-crud-table [config]="table" [pathParams]="{ id: id }" (updated)="changed.emit()" />
      }
    </div>
  `,
})
export class KnowledgeTestQuestionsComponent implements OnInit {
  readonly ui = ui;
  readonly table = KNOWLEDGE_TEST_QUESTIONS;
  readonly row = input.required<CrudRow>();
  readonly changed = output<void>();

  private readonly api = inject(ApiResource);
  private readonly auth = inject(AuthStore);

  readonly options = signal<CrudOption[]>([]);
  readonly version = signal(0);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly problem = signal<string | null>(null);
  readonly canUpdate = computed(() => this.auth.can()('assessments', 'update'));

  questionId: number | null = null;
  order: string | number = '';
  score = '';
  timeout = '';
  published = true;

  get id(): number { return this.row()['id'] as number; }

  ngOnInit(): void {
    knowledgeQuestionOptions(this.api).then(options => this.options.set(options), (error: unknown) => this.error.set(apiErrorMessage(error)));
  }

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
    this.saving.set(true);
    this.error.set(null);
    try {
      await this.api.create(`knowledge-tests/${this.id}/questions`, {
        question_id: this.questionId, score: decimal(this.score), published: this.published,
        ...(order ? { order: Number(order) } : {}), ...(this.timeout.trim() ? { timeout: this.timeout.trim() } : {}),
      });
      this.questionId = null;
      this.order = '';
      this.score = '';
      this.timeout = '';
      this.published = true;
      this.version.update(value => value + 1);
      this.changed.emit();
      this.flash('Questão adicionada ao teste.');
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  private flash(message: string): void {
    this.notice.set(message);
    setTimeout(() => { if (this.notice() === message) this.notice.set(null); }, 4000);
  }
}

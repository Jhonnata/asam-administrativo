import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudOption, CrudRow } from '../../../crud/crud.models';
import { personalityQuestionOptions } from '../personality-test-form/personality-test-form.component';

interface TestQuestion { question_id: number; order: number | null; description: string; activated: boolean }

/** Painel "Questões" de um teste (legado): as questões na ordem, "Adicionar Questão" (só do mesmo tipo) e remover. */
@Component({
  selector: 'app-personality-test-questions',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox],
  template: `
    <div class="grid content-start gap-4 p-4" data-testid="personality-test-questions-panel">
      @if (error()) {<div [class]="ui.formError" role="alert" data-testid="test-questions-error">{{ error() }}</div>}
      @if (notice()) {<div [class]="ui.notice" role="status">{{ notice() }}</div>}
      @if (row()['summary']?.locked) {<div class="rounded-[8px] border border-warn/40 bg-warn-bg px-3 py-2 text-[12px] text-ink" role="status">O teste já foi respondido: as questões não podem mudar.</div>}
      @if (canUpdate()) {
        <form class="grid grid-cols-[110px_minmax(0,1fr)] items-start gap-2" (ngSubmit)="add()" data-testid="add-test-question-form" novalidate>
          <div class="col-span-2 min-w-0">
            <alg-select-box mode="floating-label" label="Questão *" placeholder="Selecione..." dropdown-parent="body" [filter]="true" [data]="available()" field-value="id" field-text="text"
                            name="question" [(ngModel)]="questionId" (ngModelChange)="problem.set(null)" data-testid="test-question-select" />
            @if (problem()) {<div [class]="ui.fieldError">{{ problem() }}</div>}
          </div>
          <div class="min-w-0"><alg-input mode="floating-label" label="Ordem" type="number" min="0" max="1000" name="order" placeholder="1" [(ngModel)]="order" data-testid="test-question-order" /></div>
          <button type="submit" [class]="ui.btnPrimary + ' justify-self-start mt-1'" [disabled]="saving()" data-testid="test-question-add"><i class="pli-add" aria-hidden="true"></i> Adicionar Questão</button>
        </form>
      }
      <ol class="m-0 grid list-none gap-2 p-0" data-testid="test-question-list">
        @for (item of questions(); track item.question_id) {
          <li class="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-[8px] border border-line px-3 py-2" [attr.data-testid]="'test-question-row-' + item.question_id">
            <span class="w-8 text-center text-[12px] font-semibold text-ink-3" title="Ordem">{{ item.order ?? '—' }}</span>
            <span class="grid min-w-0 gap-0.5">
              <span class="truncate text-[12.5px] font-semibold" [title]="item.description">{{ item.description }}@if (!item.activated) { <small class="font-normal text-ink-3">(inativa)</small>}</span>
              @if (summary(item.question_id); as text) {<small class="truncate text-[11px] text-ink-3" [title]="text">{{ text }}</small>}
            </span>
            @if (canUpdate()) {<button type="button" [class]="ui.rowAction" title="Remover do teste" [attr.aria-label]="'Remover ' + item.description" (click)="remove(item)" [attr.data-testid]="'test-question-remove-' + item.question_id"><i class="pli-trash" aria-hidden="true"></i></button>}
          </li>
        } @empty {<li class="text-[12px] text-ink-3">{{ loading() ? 'Carregando…' : 'Nenhuma questão neste teste.' }}</li>}
      </ol>
    </div>
  `,
})
export class PersonalityTestQuestionsComponent implements OnInit {
  readonly ui = ui;
  readonly row = input.required<CrudRow>();
  readonly changed = output<void>();

  private readonly api = inject(ApiResource);
  private readonly confirm = inject(ConfirmService);
  private readonly auth = inject(AuthStore);

  readonly questions = signal<TestQuestion[]>([]);
  readonly options = signal<CrudOption[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly problem = signal<string | null>(null);
  readonly canUpdate = computed(() => this.auth.can()('personality-tests', 'update'));
  /** O select não oferece questões que já estão no teste. */
  readonly available = computed(() => { const used = new Set(this.questions().map(item => item.question_id)); return this.options().filter(option => !used.has(Number(option.id))); });

  questionId: number | null = null;
  order: string | number = '';

  private get id(): number { return this.row()['id'] as number; }

  ngOnInit(): void { void this.load(); }

  /** Texto das alternativas da questão, tirado do mesmo texto do select. */
  summary(id: number): string {
    const text = this.options().find(option => Number(option.id) === id)?.text ?? '';
    const match = /- \((.*)\)$/.exec(text);
    return match ? match[1] : '';
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const [questions, options] = await Promise.all([
        this.api.get<TestQuestion[]>(`personality-tests/${this.id}/questions`),
        personalityQuestionOptions(this.api, String(this.row()['type'])),
      ]);
      this.questions.set(questions);
      this.options.set(options);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  async add(): Promise<void> {
    if (!this.questionId) { this.problem.set('Informe a questão'); return; }
    const order = String(this.order ?? '').trim();
    if (order && !/^\d+$/.test(order)) { this.problem.set('Informe a ordem com um número inteiro.'); return; }
    this.saving.set(true);
    this.error.set(null);
    try {
      const list = await this.api.create<TestQuestion[]>(`personality-tests/${this.id}/questions`, { question_id: this.questionId, ...(order ? { order: Number(order) } : {}) });
      this.questions.set(list);
      this.questionId = null;
      this.order = '';
      this.flash('Questão adicionada ao teste.');
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  async remove(item: TestQuestion): Promise<void> {
    if (!await this.confirm.ask({ title: 'Remover questão', message: `Remover "${item.description}" deste teste? A questão continua no banco de questões.`, confirmLabel: 'Remover', danger: true })) return;
    this.error.set(null);
    try {
      await this.api.remove(`personality-tests/${this.id}/questions`, item.question_id);
      this.questions.update(list => list.filter(question => question.question_id !== item.question_id));
      this.flash('Questão removida do teste.');
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  private flash(message: string): void {
    this.changed.emit();
    this.notice.set(message);
    setTimeout(() => { if (this.notice() === message) this.notice.set(null); }, 4000);
  }
}

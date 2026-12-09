import { ChangeDetectorRef, Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { RichTextComponent } from '../../../../shared/components/rich-text/rich-text.component';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudOption, CrudRow } from '../../../crud/crud.models';

interface DraftQuestion { key: number; questionId: number | null; score: string; timeout: string; published: boolean }

const TIME = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
const DECIMAL = /^\d+([.,]\d+)?$/;

/** "2,5" ou "2.5" → 2.5; vazio ou inválido → null. */
export function decimal(value: unknown): number | null {
  const text = String(value ?? '').trim();
  return DECIMAL.test(text) ? Number(text.replace(',', '.')) : null;
}

/** Pontuação no formato do legado: vírgula decimal. */
export function decimalText(value: unknown): string {
  return value === null || value === undefined || value === '' ? '' : String(value).replace('.', ',');
}

/** Problema de um tempo limite digitado ("00:05:00"); vazio é permitido. */
export function timeProblem(value: string): string | null {
  return value.trim() && !TIME.test(value.trim()) ? 'Informe o tempo no formato 00:05:00.' : null;
}

/** Questões ativas no texto do select do legado: "{id} - {título}". */
export async function knowledgeQuestionOptions(api: ApiResource): Promise<CrudOption[]> {
  const rows = await api.all<CrudRow>('questions', { active: 1 });
  return rows.map(row => ({ id: row['id'] as number, text: `${row['id']} - ${row['name']}` }));
}

/**
 * "Cadastrar Teste" do legado (modal grande): título, pontuação (soma das questões), tempo limite, publicado e descrição;
 * na criação, "Adicionar Questão" monta a lista com pontuação, tempo e publicação de cada questão, na ordem da lista.
 * "Atualizar Teste de Conhecimento": os mesmos dados, sem as questões (elas ficam no painel "Questões").
 */
@Component({
  selector: 'app-knowledge-test-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, RichTextComponent],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" data-testid="crud-form" novalidate>
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert" data-testid="knowledge-test-error">{{ error() }}</div>}
        <div class="grid gap-4">
          <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-3">
            <div class="col-span-3">
              <alg-input mode="floating-label" label="Título *" name="name" maxlength="100" autocomplete="off" placeholder="Ex.: TR1 - EXEMPLO TEST"
                         [(ngModel)]="name" (ngModelChange)="clear('name')" data-testid="field-name" />
              @if (errors()['name']) {<div [class]="ui.fieldError">{{ errors()['name'] }}</div>}
            </div>
            <div>
              <alg-input mode="floating-label" label="Pontuação *" name="score" inputmode="decimal" autocomplete="off" placeholder="Ex.: 2,5"
                         [(ngModel)]="score" (ngModelChange)="clear('score')" data-testid="field-score" />
              @if (errors()['score']) {<div [class]="ui.fieldError">{{ errors()['score'] }}</div>}
            </div>
            <div>
              <alg-input mode="floating-label" label="Tempo Limite" name="timeout" autocomplete="off" placeholder="00:05:00" maxlength="8"
                         [(ngModel)]="timeout" (ngModelChange)="clear('timeout')" data-testid="field-timeout" />
              @if (errors()['timeout']) {<div [class]="ui.fieldError">{{ errors()['timeout'] }}</div>}
            </div>
            <div class="pt-2"><alg-toggle-switch label="Publicado?" name="published" [(ngModel)]="published" data-testid="field-published" /></div>
          </div>
          <div class="grid gap-1">
            <span class="text-[12px] font-semibold text-ink-2">Descrição *</span>
            <app-rich-text label="Descrição" placeholder="Descrição do teste" [value]="description" (valueChange)="description = $event; clear('description')" data-testid="field-description" />
            @if (errors()['description']) {<div [class]="ui.fieldError">{{ errors()['description'] }}</div>}
          </div>
          @if (!record()) {
            <section class="grid gap-3 rounded-[10px] border border-line p-3" data-testid="knowledge-test-questions">
              <div class="flex items-center justify-between gap-2">
                <h3 class="m-0 text-[12.5px] font-bold">Questões</h3>
                <button type="button" [class]="ui.btnOutline + ' min-h-8 px-3 text-[11px]'" (click)="addQuestion()" data-testid="add-test-question"><i class="pli-add" aria-hidden="true"></i> Adicionar Questão</button>
              </div>
              @if (errors()['questions']) {<div [class]="ui.fieldError" data-testid="questions-error">{{ errors()['questions'] }}</div>}
              <ol class="m-0 grid list-none gap-2 p-0">
                @for (item of questions(); track item.key; let index = $index) {
                  <li class="grid grid-cols-[24px_minmax(0,1fr)_minmax(0,1fr)_auto_auto] items-center gap-2 rounded-[8px] border border-line p-2" [attr.data-testid]="'test-question-' + (index + 1)">
                    <span class="row-span-2 self-start pt-3 text-right text-[12px] text-ink-3">{{ index + 1 }} -</span>
                    <div class="col-span-3 min-w-0"><alg-select-box mode="floating-label" label="Questão" placeholder="Selecione..." dropdown-parent="body" [filter]="true" [data]="options()" field-value="id" field-text="text"
                                    [name]="'question' + item.key" [(ngModel)]="item.questionId" (ngModelChange)="clear('questions')" [attr.data-testid]="'test-question-select-' + (index + 1)" /></div>
                    <button type="button" [class]="ui.rowAction" title="Remover questão" [attr.aria-label]="'Remover questão ' + (index + 1)" (click)="removeQuestion(index)"><i class="pli-trash" aria-hidden="true"></i></button>
                    <alg-input mode="floating-label" label="Pontuação" inputmode="decimal" placeholder="Ex.: 2,5" autocomplete="off" [name]="'score' + item.key"
                               [(ngModel)]="item.score" (ngModelChange)="sumScores()" [attr.data-testid]="'test-question-score-' + (index + 1)" />
                    <alg-input mode="floating-label" label="Tempo Limite" placeholder="00:05:00" maxlength="8" autocomplete="off" [name]="'timeout' + item.key"
                               [(ngModel)]="item.timeout" (ngModelChange)="clear('questions')" [attr.data-testid]="'test-question-timeout-' + (index + 1)" />
                    <div class="col-span-2"><alg-toggle-switch label="Publicar?" [name]="'published' + item.key" [(ngModel)]="item.published" [attr.data-testid]="'test-question-published-' + (index + 1)" /></div>
                  </li>
                } @empty {<li class="text-[12px] text-ink-3">Nenhuma questão adicionada.</li>}
              </ol>
            </section>
          }
        </div>
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="save">{{ saving() ? 'Salvando…' : record() ? 'Atualizar' : 'Cadastrar' }}</button>
      </div>
    </form>
  `,
})
export class KnowledgeTestFormComponent implements OnInit {
  readonly ui = ui;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private readonly changes = inject(ChangeDetectorRef);
  private nextKey = 1;

  name = '';
  score = '';
  timeout = '';
  published = false;
  description = '';
  readonly questions = signal<DraftQuestion[]>([]);
  readonly options = signal<CrudOption[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

  ngOnInit(): void {
    const record = this.record();
    if (!record) {
      void this.loadOptions();
      return;
    }
    this.name = String(record['name'] ?? '');
    this.score = decimalText(record['score']);
    this.timeout = String(record['timeout'] ?? '');
    this.published = record['published'] === true;
    this.description = String(record['description'] ?? '');
  }

  private async loadOptions(): Promise<void> {
    try {
      this.options.set(await knowledgeQuestionOptions(this.api));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  clear(key: string): void {
    if (this.errors()[key]) this.errors.update(list => { const { [key]: _, ...rest } = list; return rest; });
  }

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
    this.errors.set(problems);
    if (Object.keys(problems).length) return;

    const record = this.record();
    const body: Record<string, unknown> = {
      name: this.name.trim(), score: decimal(this.score), timeout: this.timeout.trim() || null, published: this.published, description: this.description,
    };
    this.saving.set(true);
    this.error.set(null);
    try {
      const result = record
        ? await this.api.update<CrudRow>('knowledge-tests', record['id'] as number, body)
        : await this.api.create<CrudRow>('knowledge-tests', {
          ...body,
          questions: this.questions().map((item, index) => ({ question_id: item.questionId, score: decimal(item.score), timeout: item.timeout.trim() || null, published: item.published, order: index })),
        });
      this.saved.emit(result);
      this.close();
    } catch (error: unknown) {
      this.errors.set(fieldErrors(error));
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  close(): void { this.aside.close('custom'); }
}

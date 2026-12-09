import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { FloatingTextareaComponent } from '../../../../shared/components/floating-textarea/floating-textarea.component';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudOption, CrudRow } from '../../../crud/crud.models';
import { PersonalityAlternative, PERSONALITY_TYPES, questionSummary } from '../../personality-traits';

interface DraftQuestion { key: number; questionId: number | null }

/** Questões ativas de um modelo, no texto do select do legado: "{id} - {enunciado} - ({palavras/fator})". */
export async function personalityQuestionOptions(api: ApiResource, type: string): Promise<CrudOption[]> {
  const rows = await api.get<CrudRow[]>('personality-questions', { type, active: 1, include: 'alternatives', per_page: 100 });
  return rows.map(row => {
    const summary = questionSummary(type, row['alternatives'] as PersonalityAlternative[] | undefined);
    return { id: row['id'] as number, text: `${row['id']} - ${row['description']}${summary ? ` - (${summary})` : ''}` };
  });
}

/**
 * "Adicionar Teste de Personalidade" do legado: título, tipo e descrição; na criação, as questões do tipo
 * escolhido entram na ordem da lista ("Adicionar Questão"). Trocar o tipo limpa a lista.
 * Na edição ("Atualizar Teste de Personalidade") só os dados do teste; as questões ficam no painel "Questões".
 */
@Component({
  selector: 'app-personality-test-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, FloatingTextareaComponent],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" data-testid="crud-form" novalidate>
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert" data-testid="personality-test-error">{{ error() }}</div>}
        <div [class]="record() ? 'grid gap-4' : 'grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-5 max-lg:grid-cols-1'">
          <div class="grid gap-4">
            <div>
              <alg-input mode="floating-label" label="Título *" name="name" maxlength="255" autocomplete="off" placeholder="Ex.: Teste de Personalidade DISC"
                         [(ngModel)]="name" (ngModelChange)="clear('name')" data-testid="field-name" />
              @if (errors()['name']) {<div [class]="ui.fieldError">{{ errors()['name'] }}</div>}
            </div>
            <div>
              <alg-select-box mode="floating-label" label="Tipo do Teste *" placeholder="Selecione..." dropdown-parent="body" [data]="types" field-value="id" field-text="text"
                              name="type" [(ngModel)]="type" (ngModelChange)="changeType()" data-testid="field-type" />
              @if (errors()['type']) {<div [class]="ui.fieldError">{{ errors()['type'] }}</div>}
            </div>
            <app-floating-textarea label="Descrição" name="description" [rows]="3" [(ngModel)]="description" data-testid="field-description" />
            @if (record()) {
              <alg-toggle-switch label="Publicado" name="published" [(ngModel)]="published" data-testid="field-published" />
              <alg-toggle-switch label="Ativo" name="activated" [(ngModel)]="activated" data-testid="field-activated" />
            }
          </div>
          @if (!record()) {
            <section class="grid gap-3 rounded-[10px] border border-line p-3" data-testid="personality-test-questions">
              <div class="flex items-center justify-between gap-2">
                <h3 class="m-0 text-[12.5px] font-bold">Questões</h3>
                <button type="button" [class]="ui.btnOutline + ' min-h-8 px-3 text-[11px]'" (click)="addQuestion()" data-testid="add-test-question"><i class="pli-add" aria-hidden="true"></i> Adicionar Questão</button>
              </div>
              @if (errors()['questions']) {<div [class]="ui.fieldError" data-testid="questions-error">{{ errors()['questions'] }}</div>}
              <ol class="m-0 grid list-none gap-2 p-0">
                @for (item of questions(); track item.key; let index = $index) {
                  <li class="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2" [attr.data-testid]="'test-question-' + (index + 1)">
                    <span class="w-6 text-right text-[12px] text-ink-3">{{ index + 1 }} -</span>
                    <alg-select-box mode="floating-label" label="Questão" placeholder="Selecione..." dropdown-parent="body" [filter]="true" [data]="options()" field-value="id" field-text="text"
                                    [name]="'question' + item.key" [(ngModel)]="item.questionId" (ngModelChange)="clear('questions')" [attr.data-testid]="'test-question-select-' + (index + 1)" />
                    <button type="button" [class]="ui.rowAction" title="Remover questão" [attr.aria-label]="'Remover questão ' + (index + 1)" (click)="removeQuestion(index)"><i class="pli-trash" aria-hidden="true"></i></button>
                  </li>
                } @empty {<li class="text-[12px] text-ink-3">Nenhuma questão adicionada.</li>}
              </ol>
            </section>
          }
        </div>
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="save">{{ saving() ? 'Salvando…' : record() ? 'Salvar' : 'Salvar Teste' }}</button>
      </div>
    </form>
  `,
})
export class PersonalityTestFormComponent implements OnInit {
  readonly ui = ui;
  readonly types = PERSONALITY_TYPES;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private nextKey = 1;
  private lastType: string | null = null;

  name = '';
  type: string | null = null;
  description = '';
  published = false;
  activated = true;
  readonly questions = signal<DraftQuestion[]>([]);
  readonly options = signal<CrudOption[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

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

  clear(key: string): void {
    if (this.errors()[key]) this.errors.update(list => { const { [key]: _, ...rest } = list; return rest; });
  }

  changeType(): void {
    if (this.type === this.lastType) return;
    this.lastType = this.type;
    this.clear('type');
    if (this.record()) return;
    this.questions.set([]);
    this.options.set([]);
    if (this.type) void this.loadOptions(this.type);
  }

  private async loadOptions(type: string): Promise<void> {
    try {
      const options = await personalityQuestionOptions(this.api, type);
      if (this.type === type) this.options.set(options);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  addQuestion(): void {
    if (!this.type) {
      this.errors.update(list => ({ ...list, questions: 'Você deve selecionar o tipo do teste.' }));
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
    this.errors.set(problems);
    if (Object.keys(problems).length) return;

    const record = this.record();
    const body: Record<string, unknown> = { name: this.name.trim(), type: this.type, description: this.description.trim() || null };
    this.saving.set(true);
    this.error.set(null);
    try {
      const result = record
        ? await this.api.update<CrudRow>('personality-tests', record['id'] as number, { ...body, published: this.published, activated: this.activated })
        : await this.api.create<CrudRow>('personality-tests', { ...body, questions: this.questions().map((item, index) => ({ question_id: item.questionId, order: index + 1 })) });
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

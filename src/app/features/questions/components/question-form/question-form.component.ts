import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { MarkdownEditorComponent } from '../../../../shared/components/markdown/markdown-editor.component';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/crud.models';
import { QUESTION_STYLES } from '../../question-styles';

interface DraftAlternative { key: number; description: string; correct: boolean }

const CAPTION = 'mb-1 block text-[10px] font-semibold uppercase tracking-[.045em] text-ink-3';

/**
 * "Cadastrar Questão" / "Editar Questão" do legado: título, nota, estilo e o conteúdo em Markdown.
 * Na criação, as alternativas (conteúdo em Markdown e se é a correta) vão junto, na ordem em que aparecem.
 * "Múltipla escolha" não é mais escolhida à mão: a v2 deduz do estilo (questão aberta não tem alternativas).
 */
@Component({
  selector: 'app-question-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, MarkdownEditorComponent],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" data-testid="crud-form" novalidate>
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert" data-testid="question-error">{{ error() }}</div>}
        <div>
          <alg-input mode="floating-label" label="Título *" name="name" maxlength="100" autocomplete="off" placeholder="Ex.: Questão Multipla escolha - Módulo 2"
                     [(ngModel)]="name" (ngModelChange)="clear('name')" data-testid="field-name" />
          @if (errors()['name']) {<div [class]="ui.fieldError">{{ errors()['name'] }}</div>}
        </div>
        <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-3 max-md:grid-cols-1">
          <div>
            <alg-input mode="floating-label" label="Nota" name="grade" inputmode="decimal" placeholder="Ex.: 5.3" [(ngModel)]="grade" (ngModelChange)="clear('grade')" data-testid="field-grade" />
            @if (errors()['grade']) {<div [class]="ui.fieldError">{{ errors()['grade'] }}</div>}
          </div>
          <alg-select-box mode="floating-label" label="Estilo Questão *" placeholder="Selecione" dropdown-parent="body" [data]="styles" field-value="id" field-text="text"
                          name="style" [(ngModel)]="style" (ngModelChange)="clear('style')" data-testid="field-style" />
        </div>
        <div>
          <span [class]="CAPTION">Descrição *</span>
          <app-markdown-editor [value]="description" (valueChange)="description = $event; clear('description')" testId="field-description" />
          @if (errors()['description']) {<div [class]="ui.fieldError">{{ errors()['description'] }}</div>}
        </div>
        @if (record()) {
          <alg-toggle-switch label="Ativo" name="activated" [(ngModel)]="activated" data-testid="field-activated" />
        } @else if (style !== 'textarea') {
          <section class="grid gap-3 border-t border-line pt-3" data-testid="question-alternatives">
            <div class="flex items-center justify-between gap-2">
              <h3 class="m-0 text-[12.5px] font-bold">Alternativas</h3>
              <button type="button" [class]="ui.btnOutline + ' min-h-8 px-3 text-[11px]'" (click)="addAlternative()" data-testid="add-alternative"><i class="pli-add" aria-hidden="true"></i> Adicionar Alternativa</button>
            </div>
            @if (errors()['alternatives']) {<div [class]="ui.fieldError">{{ errors()['alternatives'] }}</div>}
            @for (item of alternatives(); track item.key; let index = $index) {
              <fieldset class="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 rounded-[10px] border border-line p-3" [attr.data-testid]="'alternative-' + (index + 1)">
                <legend class="px-1 text-[12px] font-bold"><i class="pli-check mr-1" aria-hidden="true"></i>Alternativa - {{ index + 1 }}</legend>
                <span [class]="CAPTION">Descrição *</span>
                <app-markdown-editor height="180px" placeholder="Informe uma breve descrição." [value]="item.description" (valueChange)="item.description = $event" [testId]="'alternative-description-' + (index + 1)" />
                <div class="flex items-center justify-between gap-2">
                  <alg-toggle-switch label="Alternativa Correta?" [name]="'correct' + item.key" [(ngModel)]="item.correct" [attr.data-testid]="'alternative-correct-' + (index + 1)" />
                  <button type="button" class="min-h-7 cursor-pointer rounded-[6px] border border-bad bg-bad px-2.5 text-[11px] font-semibold text-white hover:opacity-90" (click)="removeAlternative(index)">Deletar Alternativa {{ index + 1 }}</button>
                </div>
              </fieldset>
            }
          </section>
        }
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="save">{{ saving() ? 'Salvando…' : 'Continuar' }}</button>
      </div>
    </form>
  `,
})
export class QuestionFormComponent implements OnInit {
  readonly ui = ui;
  readonly CAPTION = CAPTION;
  readonly styles = QUESTION_STYLES;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private nextKey = 1;

  name = '';
  grade = '';
  style: string | null = 'radio';
  description = '';
  activated = true;
  readonly alternatives = signal<DraftAlternative[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.name = String(record['name'] ?? '');
    this.grade = record['grade'] === null || record['grade'] === undefined ? '0' : String(record['grade']);
    this.style = (record['style'] as string | null) ?? null;
    this.description = String(record['description'] ?? '');
    this.activated = record['activated'] !== false;
  }

  clear(key: string): void {
    if (this.errors()[key]) this.errors.update(list => { const { [key]: _, ...rest } = list; return rest; });
  }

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
    this.errors.set(problems);
    if (Object.keys(problems).length) return;

    const record = this.record();
    const grade = String(this.grade ?? '').trim().replace(',', '.');
    const body: Record<string, unknown> = { name: this.name.trim(), style: this.style, description: this.description, grade: grade === '' ? null : Number(grade) };
    this.saving.set(true);
    this.error.set(null);
    try {
      let result: CrudRow;
      if (record) {
        result = await this.api.update<CrudRow>('questions', record['id'] as number, { ...body, activated: this.activated });
      } else {
        const alternatives = this.style === 'textarea' ? [] : this.alternatives().map((item, index) => ({ description: item.description, is_correct: item.correct, order: index + 1 }));
        result = await this.api.create<CrudRow>('questions', alternatives.length ? { ...body, alternatives } : body);
      }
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

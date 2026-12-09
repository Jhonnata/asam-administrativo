import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { MarkdownEditorComponent } from '../../../../shared/components/markdown/markdown-editor.component';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/crud.models';

/** "Cadastrar Alternativa" / "Atualizar Alternativa" do legado: ordem, conteúdo em Markdown e se é a correta. */
@Component({
  selector: 'app-alternative-form',
  standalone: true,
  imports: [FormsModule, InputComponent, ToggleSwitchComponent, MarkdownEditorComponent],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" data-testid="crud-form" novalidate>
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        <div class="max-w-[160px]">
          <alg-input mode="floating-label" label="Ordem" type="number" min="0" max="1000" name="order" placeholder="Ex.: 1" [(ngModel)]="order" (ngModelChange)="clear('order')" data-testid="field-order" />
          @if (errors()['order']) {<div [class]="ui.fieldError">{{ errors()['order'] }}</div>}
        </div>
        <div>
          <span class="mb-1 block text-[10px] font-semibold uppercase tracking-[.045em] text-ink-3">Descrição *</span>
          <app-markdown-editor placeholder="Informe a descrição." [value]="description" (valueChange)="description = $event; clear('description')" testId="field-description" />
          @if (errors()['description']) {<div [class]="ui.fieldError">{{ errors()['description'] }}</div>}
        </div>
        <alg-toggle-switch label="Alternativa Correta?" name="is_correct" [(ngModel)]="correct" (ngModelChange)="clear('is_correct')" data-testid="field-is_correct" />
        @if (errors()['is_correct']) {<div [class]="ui.fieldError">{{ errors()['is_correct'] }}</div>}
        @if (record()) {<alg-toggle-switch label="Ativo" name="activated" [(ngModel)]="activated" data-testid="field-activated" />}
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="save">{{ saving() ? 'Salvando…' : 'Continuar' }}</button>
      </div>
    </form>
  `,
})
export class AlternativeFormComponent implements OnInit {
  readonly ui = ui;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);

  order: string | number = '';
  description = '';
  correct = false;
  activated = true;
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.order = record['order'] === null || record['order'] === undefined ? '' : Number(record['order']);
    this.description = String(record['description'] ?? '');
    this.correct = record['is_correct'] === true;
    this.activated = record['activated'] !== false;
  }

  clear(key: string): void {
    if (this.errors()[key]) this.errors.update(list => { const { [key]: _, ...rest } = list; return rest; });
  }

  async save(): Promise<void> {
    const problems: Record<string, string> = {};
    if (!this.description.trim()) problems['description'] = 'Informe o conteúdo da questão';
    const order = String(this.order ?? '').trim();
    if (order && !/^\d+$/.test(order)) problems['order'] = 'Informe a ordem com um número inteiro.';
    this.errors.set(problems);
    if (Object.keys(problems).length) return;

    const record = this.record();
    const body: Record<string, unknown> = { description: this.description, is_correct: this.correct, ...(order ? { order: Number(order) } : {}) };
    this.saving.set(true);
    this.error.set(null);
    try {
      const path = this.resource() ?? '';
      const result = record
        ? await this.api.update<CrudRow>(path, record['id'] as number, { ...body, activated: this.activated })
        : await this.api.create<CrudRow>(path, body);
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

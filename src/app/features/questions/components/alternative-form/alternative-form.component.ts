import { Component, computed, inject, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, ToggleSwitchComponent } from '@algures/components';
import { MarkdownEditorComponent } from '../../../../shared/components/markdown/markdown-editor.component';
import { RecordFormStore } from '../../../../shared/states/record-form.store';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/models/crud.models';

/**
 * "Cadastrar Alternativa" / "Atualizar Alternativa" do legado: ordem, conteúdo em Markdown e se é a correta.
 *
 * É aberto pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-alternative-form',
  standalone: true,
  imports: [FormsModule, InputComponent, ToggleSwitchComponent, MarkdownEditorComponent],
  providers: [RecordFormStore],
  templateUrl: './alternative-form.component.html',
})
export class AlternativeFormComponent implements OnInit {
  readonly ui = ui;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly store = inject(RecordFormStore);
  private readonly aside = inject(AsideService);

  order: string | number = '';
  description = '';
  correct = false;
  activated = true;
  readonly saving = computed(() => this.store.form().saving);
  readonly error = computed(() => this.store.form().error);
  readonly errors = computed(() => this.store.form().errors);

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.order = record['order'] === null || record['order'] === undefined ? '' : Number(record['order']);
    this.description = String(record['description'] ?? '');
    this.correct = record['is_correct'] === true;
    this.activated = record['activated'] !== false;
  }

  clear(key: string): void { this.store.clearError(key); }

  async save(): Promise<void> {
    const problems: Record<string, string> = {};
    if (!this.description.trim()) problems['description'] = 'Informe o conteúdo da questão';
    const order = String(this.order ?? '').trim();
    if (order && !/^\d+$/.test(order)) problems['order'] = 'Informe a ordem com um número inteiro.';
    this.store.setErrors(problems);
    if (Object.keys(problems).length) return;

    const record = this.record();
    const body: Record<string, unknown> = { description: this.description, is_correct: this.correct, ...(order ? { order: Number(order) } : {}) };
    const result = await this.store.save(this.resource() ?? '', record?.['id'] ?? null, record ? { ...body, activated: this.activated } : body);
    if (!result) return;
    this.saved.emit(result as CrudRow);
    this.close();
  }

  close(): void { this.aside.close('custom'); }
}

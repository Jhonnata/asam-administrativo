import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudOption } from '../../../crud/crud.models';
import { PublicId } from '../../../../core/public-id';

/**
 * "Add Ocorrência" da lista de presença (`overview.addOccurrenceLesson`): aprendiz da lista, pendências (escolhidas ou
 * digitadas, como as tags do select2 do legado) e observações, gravadas na própria aula.
 */
@Component({
  selector: 'app-sheet-occurrence',
  standalone: true,
  imports: [FormsModule, SelectBox],
  templateUrl: './sheet-occurrence.component.html',
  styleUrl: './sheet-occurrence.component.css',
})
export class SheetOccurrenceComponent implements OnInit {
  readonly ui = ui;
  readonly sheetId = input.required<PublicId>();
  readonly people = input<CrudOption[]>([]);
  readonly selected = input<number | null>(null);
  readonly saved = output<void>();
  private readonly api = inject(ApiResource);

  apprentice: number | null = null;
  pendencies: string[] = [];
  draft = '';
  note = '';
  readonly options = signal<CrudOption[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  ngOnInit(): void { this.apprentice = this.selected(); }

  addPendency(event?: Event): void {
    event?.preventDefault();
    const value = this.draft.trim().replace(/;/g, ',');
    if (!value) return;
    if (!this.options().some(option => option.id === value)) this.options.update(options => [...options, { id: value, text: value }]);
    if (!this.pendencies.includes(value)) this.pendencies = [...this.pendencies, value];
    this.draft = '';
  }

  async save(): Promise<void> {
    if (!this.apprentice) { this.error.set('Você deve informar o nome do aprendiz.'); return; }
    if (!this.pendencies.length) { this.error.set('Você deve informar ao menos uma pendência.'); return; }
    this.error.set(null);
    this.saving.set(true);
    try {
      await this.api.create('occurrences', { apprentice_id: this.apprentice, pendencies: this.pendencies, note: this.note.trim() || null, sheet_id: this.sheetId() });
      this.saved.emit();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error, 'Não foi possível registrar a ocorrência.'));
    } finally {
      this.saving.set(false);
    }
  }
}

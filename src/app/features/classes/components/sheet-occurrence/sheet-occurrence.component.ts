import { Component, inject, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectBox } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { CrudOption } from '../../../crud/models/crud.models';
import { PublicId } from '../../../../core/public-id';
import { SheetOccurrenceStore } from '../../states/sheet-occurrence.store';

/**
 * "Add Ocorrência" da lista de presença (`overview.addOccurrenceLesson`): aprendiz da lista, pendências (escolhidas ou
 * digitadas, como as tags do select2 do legado) e observações, gravadas na própria aula.
 *
 * É aberto num painel lateral, por isso tem a própria store.
 */
@Component({
  selector: 'app-sheet-occurrence',
  standalone: true,
  imports: [FormsModule, SelectBox],
  providers: [SheetOccurrenceStore],
  templateUrl: './sheet-occurrence.component.html',
  styleUrl: './sheet-occurrence.component.css',
})
export class SheetOccurrenceComponent implements OnInit {
  readonly ui = ui;
  readonly sheetId = input.required<PublicId>();
  readonly people = input<CrudOption[]>([]);
  readonly selected = input<number | null>(null);
  readonly saved = output<void>();
  private readonly store = inject(SheetOccurrenceStore);

  apprentice: number | null = null;
  pendencies: string[] = [];
  draft = '';
  note = '';
  readonly options = this.store.options;
  readonly saving = this.store.saving;
  readonly error = this.store.error;

  ngOnInit(): void { this.apprentice = this.selected(); }

  addPendency(event?: Event): void {
    event?.preventDefault();
    const value = this.draft.trim().replace(/;/g, ',');
    if (!value) return;
    this.store.addOption(value);
    if (!this.pendencies.includes(value)) this.pendencies = [...this.pendencies, value];
    this.draft = '';
  }

  async save(): Promise<void> {
    if (!this.apprentice) { this.store.setError('Você deve informar o nome do aprendiz.'); return; }
    if (!this.pendencies.length) { this.store.setError('Você deve informar ao menos uma pendência.'); return; }
    if (await this.store.create({ apprentice_id: this.apprentice, pendencies: this.pendencies, note: this.note.trim() || null, sheet_id: this.sheetId() })) this.saved.emit();
  }
}

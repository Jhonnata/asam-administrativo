import { Component, computed, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { v2Table } from '@shared/grid/utils/v2-table';
import { ui } from '@shared/ui/tw';
import { AbsenceFiltersComponent } from '../../components/absence-filters/absence-filters.component';
import { AbsenceTableComponent } from '../../components/absence-table/absence-table.component';
import { JustifyFormComponent } from '../../components/justify-form/justify-form.component';
import { NoteFormComponent } from '../../components/note-form/note-form.component';
import { absenceColumns } from '../../configs/absences.configs';
import { AbsenceRow, Justification } from '../../models/absences.models';
import { AbsencesStore } from '../../states/absences.store';

/** Controle de Faltas: as faltas lançadas, com justificativa, observação e etiqueta por linha. */
@Component({
  selector: 'app-absences-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [AbsenceFiltersComponent, AbsenceTableComponent],
  providers: [AbsencesStore],
  templateUrl: './absences-page.component.html',
})
export class AbsencesPageComponent {
  readonly ui = ui;
  readonly store = inject(AbsencesStore);
  private readonly aside = inject(AsideService);
  private readonly table = viewChild(AbsenceTableComponent);

  readonly remote = v2Table('attendance-sheets/absences', () => this.store.params(), {}, 'sheet_id');
  readonly search = (term: string) => this.store.searchApprentices(term);
  /** Só se refaz quando a coluna de empresa entra ou sai. */
  readonly columns = computed(() => absenceColumns(this.store.withContract()));

  constructor() {
    void this.store.loadOptions();
    effect(() => {
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  justify(row: AbsenceRow): void {
    this.store.resetForm();
    this.aside.open(JustifyFormComponent, {
      inputs: { row, saving: this.store.saving, error: this.store.formError },
      outputs: {
        submitted: (value: Justification) => void this.close(this.store.justify(row, value)),
        cancelled: () => this.aside.close('custom'),
      },
      title: `Justificar Falta(s) - ${row.apprentice.name ?? ''}`,
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `justify-${row.sheet_id}-${row.apprentice.id}`,
    });
  }

  annotate(row: AbsenceRow): void {
    this.store.resetForm();
    this.aside.open(NoteFormComponent, {
      inputs: { row, saving: this.store.saving, error: this.store.formError },
      outputs: {
        submitted: (note: string) => void this.close(this.store.note(row, note)),
        cancelled: () => this.aside.close('custom'),
      },
      title: `Observações - ${row.apprentice.name ?? ''}`,
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `note-${row.sheet_id}-${row.apprentice.id}`,
    });
  }

  private async close(saved: Promise<boolean>): Promise<void> {
    if (await saved) this.aside.close('custom');
  }
}

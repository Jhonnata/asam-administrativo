import { Component, input, output, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectBox } from '@algures/components';
import { PublicId } from '@core/utils/public-id';
import { AutocompleteComponent, AutocompleteOption } from '@shared/components/autocomplete/autocomplete.component';
import { ui } from '@shared/ui/tw';
import { ABSENCE_TAGS } from '../../configs/absences.configs';
import { AbsenceFilters, ClassOption, Option } from '../../models/absences.models';

/** Barra de filtros do legado: aprendiz, turma, empresa, etiqueta e a lixeira que limpa tudo. */
@Component({
  selector: 'app-absence-filters',
  standalone: true,
  imports: [AutocompleteComponent, FormsModule, SelectBox],
  templateUrl: './absence-filters.component.html',
})
export class AbsenceFiltersComponent {
  readonly filters = input.required<AbsenceFilters>();
  readonly classes = input.required<ClassOption[]>();
  readonly partners = input.required<Option[]>();
  readonly search = input.required<(term: string) => Promise<AutocompleteOption[]>>();

  readonly changed = output<Partial<AbsenceFilters>>();
  readonly cleared = output<void>();

  readonly ui = ui;
  readonly tags = ABSENCE_TAGS;
  private readonly apprentice = viewChild(AutocompleteComponent);

  pickApprentice(value: AutocompleteOption | null): void {
    const current = this.filters().apprentice;
    if (String(value?.id ?? '') === String(current?.id ?? '')) return;
    this.changed.emit({ apprentice: value ? { id: value.id as PublicId, text: value.text } : null });
  }

  clear(): void {
    this.apprentice()?.reset();
    this.cleared.emit();
  }
}

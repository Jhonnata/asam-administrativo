import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, SelectBox } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { dateOf, dayOf } from '../../../../shared/utils/datepicker-dates';
import { CLASS_MODES, CONTRACT_STATUS, PAYROLL_OPTIONS, PERIOD_FIELDS } from '../../configs/contracts.configs';
import { ContractFilters, FilterPatch, PeriodPreset } from '../../models/contracts-page.models';

/** Painel de filtros dos contratos. */
@Component({
  selector: 'app-contract-filters',
  standalone: true,
  imports: [AlguresDatepickerComponent, FormsModule, SelectBox],
  templateUrl: './contract-filters.component.html',
})
export class ContractFiltersComponent {
  readonly filters = input.required<ContractFilters>();
  readonly classes = input<{ id: string; text: string }[]>([]);
  readonly periodIncomplete = input(false);

  readonly filterChange = output<FilterPatch>();
  readonly preset = output<PeriodPreset>();
  readonly cleared = output<void>();

  readonly ui = ui;
  readonly dateOf = dateOf;
  readonly dayOf = dayOf;
  readonly classModes = CLASS_MODES;
  readonly periodFields = PERIOD_FIELDS;
  readonly payrolls = PAYROLL_OPTIONS;
  readonly statuses = CONTRACT_STATUS;

  set<K extends keyof ContractFilters>(key: K, value: ContractFilters[K] | null): void {
    this.filterChange.emit({ key, value });
  }
}

import { Component, input, output } from '@angular/core';
import { ui } from '../../../../shared/ui/tw';
import { CrudImportComponent } from '../../../crud/components/crud-import/crud-import.component';
import { CONTRACT_IMPORT_HINT } from '../../configs/contracts.configs';

/** Aba "Importar Dados": modelos, rotinas das turmas e envio da planilha. */
@Component({
  selector: 'app-contract-import',
  standalone: true,
  imports: [CrudImportComponent],
  templateUrl: './contract-import.component.html',
})
export class ContractImportComponent {
  readonly running = input<string | null>(null);
  readonly canUpdateClasses = input(false);

  readonly template = output<'xlsx' | 'csv'>();
  readonly syncClasses = output<void>();
  readonly concludeContinuing = output<void>();

  readonly ui = ui;
  readonly hint = CONTRACT_IMPORT_HINT;
}

import { Component, effect, inject, OnInit, untracked, viewChild } from '@angular/core';
import { tag, ui } from '../../../../shared/ui/tw';
import { CrudTableComponent } from '../../../crud/components/crud-table/crud-table.component';
import { CONTRACTS } from '../../../crud/configs/partners.configs';
import { ContractFiltersComponent } from '../../components/contract-filters/contract-filters.component';
import { ContractImportComponent } from '../../components/contract-import/contract-import.component';
import { ContractsState } from '../../models/contracts-page.models';
import { ContractsStore } from '../../states/contracts.store';

/**
 * Tela de Contratos do legado (`Contracts/Views/default.php`). Aba GERAL: "Cadastrar Contrato", "Filtros" (com a
 * contagem dos ativos; turmas todas/atual, turma, tipo de período, atalhos, intervalo, status e Folha ASAM,
 * guardados na sessão do navegador) e "Atualizar contratos". Aba "Importar Dados": modelos XLSX/CSV, as rotinas
 * "Atualizar Situação Aprendizes" e "Atualizar Turma Continuada" e a importação da planilha.
 */
@Component({
  selector: 'app-contracts-page',
  standalone: true,
  imports: [CrudTableComponent, ContractFiltersComponent, ContractImportComponent],
  providers: [ContractsStore],
  templateUrl: './contracts-page.component.html',
})
export class ContractsPageComponent implements OnInit {
  readonly ui = ui;
  readonly tag = tag;
  readonly config = CONTRACTS;
  readonly store = inject(ContractsStore);
  private readonly table = viewChild(CrudTableComponent);

  constructor() {
    effect(() => {
      if (this.store.version()) untracked(() => this.table()?.reload());
    });
  }

  ngOnInit(): void {
    if (this.store.activeCount() > 0) this.store.toggleFilters();
  }

  tabClass(tab: ContractsState['tab']): string {
    return `inline-flex items-center gap-1.5 rounded-[6px] border-0 px-3 py-1 text-[11.5px] font-semibold cursor-pointer ${this.store.tab() === tab ? 'bg-card text-unip shadow-sm' : 'bg-transparent text-ink-3'}`;
  }
}

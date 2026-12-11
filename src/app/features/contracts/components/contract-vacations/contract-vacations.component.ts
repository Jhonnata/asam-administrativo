import { ChangeDetectorRef, Component, inject, input, output, TemplateRef, ViewContainerRef } from '@angular/core';
import { TemplateAside } from '../../../../shared/services/template-aside';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, SelectBox } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { dateOf, dayOf } from '../../../../shared/utils/datepicker-dates';
import { CrudTableComponent } from '../../../crud/components/crud-table/crud-table.component';
import { CrudConfig, CrudRow } from '../../../crud/models/crud.models';
import { CONTRACT_VACATIONS, VACATION_TYPES } from '../../../crud/configs/partners.configs';
import { BadgeContract } from '../../models/contract-badge.models';
import { ContractVacationsStore } from '../../states/contract-vacations.store';

/**
 * O que abre ao expandir um contrato no legado (`contract.asideDetail`): a "Lista de Férias/Suspensão Contratos"
 * com Empresa, Turma, Início, Término, Tipo e Obs. editáveis na célula, o "Add Férias/Suspensão Contrato"
 * (período obrigatório, tipo e observações) e os botões "Crachá avulso" e "Crachá avulso V2".
 *
 * É aberto pelo motor de cadastros (crud), não por uma página, por isso tem a própria store.
 */
@Component({
  selector: 'app-contract-vacations',
  standalone: true,
  imports: [AlguresDatepickerComponent, FormsModule, SelectBox, CrudTableComponent],
  providers: [ContractVacationsStore],
  templateUrl: './contract-vacations.component.html',
})
export class ContractVacationsComponent {
  readonly dateOf = dateOf;
  readonly dayOf = dayOf;
  readonly ui = ui;
  readonly types = VACATION_TYPES;
  readonly row = input.required<CrudRow>();
  readonly changed = output<void>();
  private readonly panels = inject(TemplateAside);
  private readonly panelView = inject(ViewContainerRef);
  private closePanel: (() => void) | null = null;
  readonly store = inject(ContractVacationsStore);
  private readonly changes = inject(ChangeDetectorRef);
  startedAt = '';
  endedAt = '';
  type = 'vacation';
  note = '';

  /** No painel o cadastro é o formulário acima (o legado abria um modal), por isso sem o botão Novo. */
  readonly config: CrudConfig = { ...CONTRACT_VACATIONS, noCreate: true };

  async add(): Promise<void> {
    const { startedAt, endedAt, type, note } = this;
    if (!(await this.store.add(this.row()['id'], { startedAt, endedAt, type, note }))) return;
    this.startedAt = '';
    this.endedAt = '';
    this.type = 'vacation';
    this.note = '';
    this.closePanel?.();
    this.changed.emit();
    this.changes.markForCheck();
  }

  badge(version: 1 | 2): void {
    void this.store.badge(this.row() as BadgeContract, version);
  }

  openForm(panel: TemplateRef<unknown>): void {
    this.closePanel = this.panels.open(panel, this.panelView, 'Férias / suspensão do contrato');
  }
}

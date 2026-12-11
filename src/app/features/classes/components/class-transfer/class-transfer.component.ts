import { Component, inject, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, SelectBox } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { TRANSFER_STATUS } from '../../configs/class-transfer.configs';
import { PublicId } from '../../../../core/public-id';
import { ClassTransferStore } from '../../states/class-transfer.store';

/**
 * "Transferir Aprendiz(es)" do overview (`overview.transferApprentices`): escolhe aprendizes em andamento desta turma,
 * a turma de destino e o status, e os matricula lá.
 *
 * É aberto num painel lateral, por isso tem a própria store.
 */
@Component({
  selector: 'app-class-transfer',
  standalone: true,
  imports: [FormsModule, SelectBox],
  providers: [ClassTransferStore],
  templateUrl: './class-transfer.component.html',
})
export class ClassTransferComponent implements OnInit {
  readonly ui = ui;
  readonly status = TRANSFER_STATUS;
  readonly classId = input.required<PublicId>();
  readonly changed = output<void>();
  readonly aside = inject(AsideService);
  private readonly store = inject(ClassTransferStore);

  apprenticeIds: PublicId[] = [];
  target: number | null = null;
  state = 'inProgress';
  readonly apprentices = this.store.apprentices;
  readonly classes = this.store.classes;
  readonly saving = this.store.saving;
  readonly error = this.store.error;

  ngOnInit(): void { void this.store.load(this.classId()); }

  search(term: string): void { this.store.search(term, this.target, this.classId()); }

  async save(): Promise<void> {
    if (!this.apprenticeIds.length || !this.target) {
      this.store.setError('Informe os aprendizes e a turma de destino.');
      return;
    }
    if (!await this.store.transfer(this.target, { apprentice_ids: this.apprenticeIds, status: this.state })) return;
    this.changed.emit();
    this.aside.close('custom');
  }
}

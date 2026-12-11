import { Component, inject, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, AsideService, SelectBox, ToggleSwitchComponent, RichTextComponent } from '@algures/components';
import { PublicId } from '../../../../core/public-id';
import { ui } from '../../../../shared/ui/tw';
import { dateOf, dayOf } from '../../../../shared/utils/datepicker-dates';
import { CrudConfig, CrudRow } from '../../../crud/models/crud.models';
import { CONTRACT_STATUS, DEPARTMENTS } from '../../configs/contracts.configs';
import { Row } from '../../models/contract-form.models';
import { ContractFormStore } from '../../states/contract-form.store';

const day = (value: unknown) => (value ? String(value).slice(0, 10) : '');

/**
 * "Cadastrar Contrato" e "Editar Contrato" do legado (painel lateral): aprendiz (só ao cadastrar, busca a partir de
 * 3 letras), empresa ("nome - (cnpj)"), turmas (ao cadastrar, todas; ao editar, as do aprendiz), período, status,
 * departamento, "Folha Asam?" (ligada ao cadastrar) e observações com editor.
 *
 * É aberto pelo motor de cadastros (crud), não por uma página, por isso tem a própria store.
 */
@Component({
  selector: 'app-contract-form',
  standalone: true,
  imports: [AlguresDatepickerComponent, FormsModule, SelectBox, ToggleSwitchComponent, RichTextComponent],
  providers: [ContractFormStore],
  templateUrl: './contract-form.component.html',
})
export class ContractFormComponent implements OnInit {
  readonly dateOf = dateOf;
  readonly dayOf = dayOf;
  readonly ui = ui;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  readonly store = inject(ContractFormStore);
  private readonly aside = inject(AsideService);
  readonly statuses = CONTRACT_STATUS;
  readonly departments = DEPARTMENTS;

  apprenticeId: PublicId | null = null;
  partnerId: PublicId | null = null;
  classIds: string[] = [];
  startedAt = '';
  endedAt = '';
  status: string | null = null;
  department: string | null = null;
  payroll = true;
  note = '';

  ngOnInit(): void {
    const record = this.record();
    const classes = (record?.['classes'] as Row[] | undefined) ?? [];
    if (record) {
      this.partnerId = record['partner_id'] ?? null;
      this.classIds = classes.map(item => String(item['identifier'])).filter(Boolean);
      this.startedAt = day(record['started_at']);
      this.endedAt = day(record['ended_at']);
      this.status = record['status'] ?? null;
      this.department = record['department'] ?? null;
      this.payroll = record['payroll'] === true;
      this.note = String(record['note'] ?? '');
    }
    void this.store.loadPartners();
    void this.store.loadClasses(record ? String(record['apprentice_id']) : null, classes);
  }

  private problems(): Record<string, string> {
    const problems: Record<string, string> = {};
    if (!this.record() && !this.apprenticeId) problems['apprentice_id'] = 'Você deve informar um Aprendiz.';
    if (!this.partnerId) problems['partner_id'] = 'Você deve informar uma Empresa.';
    if (!this.startedAt) problems['started_at'] = 'Informe da data de Início';
    else if (this.endedAt && this.endedAt < this.startedAt) problems['ended_at'] = 'O término não pode ser anterior ao início.';
    return problems;
  }

  async save(): Promise<void> {
    const problems = this.problems();
    this.store.setErrors(problems);
    if (Object.keys(problems).length) return;
    const record = this.record();
    const body: Record<string, unknown> = {
      partner_id: this.partnerId, started_at: this.startedAt, ended_at: this.endedAt || null, department: this.department || null,
      payroll: this.payroll, note: this.note.replace(/<[^>]*>|&nbsp;/g, '').trim() ? this.note : null, classes: this.classIds,
    };
    if (this.status) body['status'] = this.status;
    if (!record) body['apprentice_id'] = this.apprenticeId;
    const saved = await this.store.save(record?.['id'] ?? null, body);
    if (saved) {
      this.saved.emit(saved);
      this.close();
    }
  }

  close(): void { this.aside.close('custom'); }
}

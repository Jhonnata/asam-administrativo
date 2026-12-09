import { ChangeDetectorRef, Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudTableComponent } from '../../../crud/components/crud-table/crud-table.component';
import { CrudConfig, CrudRow } from '../../../crud/crud.models';
import { CONTRACT_VACATIONS, VACATION_TYPES } from '../../../crud/partners.configs';
import { BadgeContract, printApprenticeBadge, printApprenticeBadgeV2 } from '../../contract-badge';

/**
 * O que abre ao expandir um contrato no legado (`contract.asideDetail`): a "Lista de Férias/Suspensão Contratos"
 * com Empresa, Turma, Início, Término, Tipo e Obs. editáveis na célula, o "Add Férias/Suspensão Contrato"
 * (período obrigatório, tipo e observações) e os botões "Crachá avulso" e "Crachá avulso V2".
 */
@Component({
  selector: 'app-contract-vacations',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, CrudTableComponent],
  template: `
    <div class="grid gap-3 p-4" data-testid="contract-vacations">
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" [class]="ui.btnOutline" (click)="badge(1)" [disabled]="printing()" data-testid="contract-badge"><i class="pli-identification-badge" aria-hidden="true"></i> Crachá avulso</button>
        <button type="button" [class]="ui.btnOutline" (click)="badge(2)" [disabled]="printing()" data-testid="contract-badge-v2"><i class="pli-identification-badge" aria-hidden="true"></i> Crachá avulso V2</button>
      </div>
      @if (canCreate()) {
        <form class="grid gap-3 rounded-[10px] border border-line bg-soft p-3" (ngSubmit)="add()" novalidate data-testid="vacation-form">
          <div class="text-[12px] font-bold text-ink">Add Férias/Suspensão Contrato</div>
          <div class="flex flex-wrap items-start gap-3">
            <div class="min-w-36 flex-1"><alg-input mode="floating-label" type="date" label="Data Início *" name="started_at" [(ngModel)]="startedAt" data-testid="vacation-started_at" />
              @if (errors()['started_at']) {<div [class]="ui.fieldError">{{ errors()['started_at'] }}</div>}</div>
            <div class="min-w-36 flex-1"><alg-input mode="floating-label" type="date" label="Data Término *" name="ended_at" [(ngModel)]="endedAt" data-testid="vacation-ended_at" />
              @if (errors()['ended_at']) {<div [class]="ui.fieldError">{{ errors()['ended_at'] }}</div>}</div>
            <div class="min-w-44 flex-1"><alg-select-box mode="floating-label" label="Tipo" dropdown-parent="body" [allow-clear]="false" [data]="types" field-value="id" field-text="text" name="type" [(ngModel)]="type" data-testid="vacation-type" /></div>
          </div>
          <label class="block"><span class="mb-1 block text-[10px] font-semibold uppercase tracking-[.05em] text-ink-3">Observações:</span>
            <textarea class="min-h-20 w-full rounded-[7px] border border-line bg-card px-3 py-2 text-[12px] outline-none focus:border-unip" name="note" [(ngModel)]="note" data-testid="vacation-note"></textarea></label>
          @if (error()) {<div [class]="ui.formError" role="alert" data-testid="vacation-error">{{ error() }}</div>}
          <div class="flex justify-end"><button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="vacation-add">{{ saving() ? 'Salvando…' : 'Adicionar' }}</button></div>
        </form>
      }
      @if (badgeError()) {<div [class]="ui.formError" role="alert">{{ badgeError() }}</div>}
      @for (key of [version()]; track key) {
        <app-crud-table [config]="config" [pathParams]="{ id: row()['id'] }" />
      }
    </div>
  `,
})
export class ContractVacationsComponent {
  readonly ui = ui;
  readonly types = VACATION_TYPES;
  readonly row = input.required<CrudRow>();
  readonly changed = output<void>();
  private readonly api = inject(ApiResource);
  private readonly auth = inject(AuthStore);
  private readonly changes = inject(ChangeDetectorRef);
  readonly canCreate = computed(() => this.auth.can()('contracts', 'create'));
  readonly version = signal(0);
  readonly saving = signal(false);
  readonly printing = signal(false);
  readonly error = signal<string | null>(null);
  readonly badgeError = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});
  startedAt = '';
  endedAt = '';
  type = 'vacation';
  note = '';

  /** No painel o cadastro é o formulário acima (o legado abria um modal), por isso sem o botão Novo. */
  readonly config: CrudConfig = { ...CONTRACT_VACATIONS, noCreate: true };

  async add(): Promise<void> {
    const problems: Record<string, string> = {};
    if (!this.startedAt) problems['started_at'] = 'Informe da data de Início';
    if (!this.endedAt) problems['ended_at'] = 'Informe da data de Término';
    this.errors.set(problems);
    if (Object.keys(problems).length) return;
    this.saving.set(true);
    this.error.set(null);
    try {
      await this.api.create(`contracts/${this.row()['id']}/vacations`, { started_at: this.startedAt, ended_at: this.endedAt, type: this.type, note: this.note.trim() || null });
      this.startedAt = '';
      this.endedAt = '';
      this.type = 'vacation';
      this.note = '';
      this.version.update(value => value + 1);
      this.changed.emit();
    } catch (error: unknown) {
      this.errors.set(fieldErrors(error));
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
      this.changes.markForCheck();
    }
  }

  async badge(version: 1 | 2): Promise<void> {
    this.printing.set(true);
    this.badgeError.set(null);
    try {
      const contract = this.row() as BadgeContract;
      await (version === 1 ? printApprenticeBadge(contract) : printApprenticeBadgeV2(contract));
    } catch (error: unknown) {
      this.badgeError.set(error instanceof Error ? error.message : 'Não foi possível gerar o crachá.');
    } finally {
      this.printing.set(false);
      this.changes.markForCheck();
    }
  }
}

import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/crud.models';
import { dateOf, dayOf, WEEKDAYS } from '../../class-dates';

interface Option { id: number; name: string }

/**
 * "Cadastrar Turma" / "Atualizar Turma" do painel do grupo: nome (mín. 10 letras), empresa ou ambientação,
 * período (sem término para empresa/ambientação), vagas, média, dia da semana (empresa) e descrição; na
 * edição também o grupo. O grupo e o curso vêm do grupo aberto (`config.params.module_id`).
 */
@Component({
  selector: 'app-group-class-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, AlguresDatepickerComponent],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" data-testid="crud-form" novalidate>
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        <div>
          <alg-input mode="floating-label" label="Nome *" name="name" maxlength="100" autocomplete="off" placeholder="Nome da Turma" [ngModel]="name" (ngModelChange)="name = upper($event); clearError('name')" data-testid="field-name" />
          @if (errors()['name']) {<div [class]="ui.fieldError">{{ errors()['name'] }}</div>}
        </div>
        <div class="grid grid-cols-2 gap-3 max-md:grid-cols-1">
          <alg-toggle-switch label="Turma de Empresa?" name="company" [disabled]="ambiance" [ngModel]="company" (ngModelChange)="setCompany($event)" data-testid="field-only_with_contract" />
          <alg-toggle-switch label="Turma de Ambientação?" name="ambiance" [disabled]="company" [ngModel]="ambiance" (ngModelChange)="setAmbiance($event)" data-testid="field-ambiance" />
        </div>
        <div class="grid grid-cols-2 gap-3 max-md:grid-cols-1">
          <div>
            <div class="dp-float min-w-0"><span class="dp-label">Data Início *</span><alg-datepicker [value]="dateOf(startedAt)" (valueChange)="startedAt = dayOf($event); clearError('started_at')" placeholder="dd/mm/aaaa" modal-parent="body" data-testid="field-started_at" /></div>
            @if (errors()['started_at']) {<div [class]="ui.fieldError">{{ errors()['started_at'] }}</div>}
          </div>
          <div>
            @if (company || ambiance) {
              <alg-input mode="floating-label" label="Data Término" name="endedLocked" [disabled]="true" placeholder="Sem término" ngModel="" />
            } @else {
              <div class="dp-float min-w-0"><span class="dp-label">Data Término</span><alg-datepicker [value]="dateOf(endedAt)" (valueChange)="endedAt = dayOf($event)" [clearable]="true" placeholder="dd/mm/aaaa" modal-parent="body" data-testid="field-ended_at" /></div>
            }
            @if (errors()['ended_at']) {<div [class]="ui.fieldError">{{ errors()['ended_at'] }}</div>}
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3 max-md:grid-cols-1">
          <alg-input mode="floating-label" label="Nº de Vagas" name="places" inputmode="numeric" placeholder="Ex.: 30" [ngModel]="places" (ngModelChange)="places = digits($event)" data-testid="field-offered_places" />
          <div>
            <alg-input mode="floating-label" label="Média" name="grades" inputmode="decimal" placeholder="Ex.: 60.5" [ngModel]="grades" (ngModelChange)="grades = grade($event); clearError('minimum_grades')" data-testid="field-minimum_grades" />
            @if (errors()['minimum_grades']) {<div [class]="ui.fieldError">{{ errors()['minimum_grades'] }}</div>}
          </div>
        </div>
        @if (record()) {
          <alg-select-box mode="floating-label" label="Grupo" placeholder="Selecione..." dropdown-parent="body" [filter]="true" [data]="groups()" field-value="id" field-text="name" name="module" [(ngModel)]="moduleId" data-testid="field-module_id" />
        }
        @if (record() ? !ambiance : company) {
          <alg-select-box mode="floating-label" label="Dia da Semana" placeholder="Selecione..." dropdown-parent="body" [data]="weekdays" field-value="id" field-text="text" name="day" [(ngModel)]="day" data-testid="field-day_of_week" />
        }
        <label>
          <span class="mb-1 block text-[10px] font-semibold uppercase tracking-[.045em] text-ink-3">Descrição</span>
          <textarea class="w-full rounded-[7px] border border-line bg-card px-3 py-2 text-[12px] outline-none focus:border-unip" name="description" rows="7" placeholder="Informe uma breve descrição." [(ngModel)]="description" data-testid="field-description"></textarea>
        </label>
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="save">{{ saving() ? 'Salvando…' : 'Continuar' }}</button>
      </div>
    </form>
  `,
})
export class GroupClassFormComponent implements OnInit {
  readonly ui = ui;
  readonly weekdays = WEEKDAYS.slice(0, 5);
  readonly dateOf = dateOf;
  readonly dayOf = dayOf;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);

  name = '';
  company = false;
  ambiance = false;
  startedAt = '';
  endedAt = '';
  places = '';
  grades = '';
  day: string | null = null;
  description = '';
  moduleId: number | null = null;
  readonly groups = signal<Option[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

  async ngOnInit(): Promise<void> {
    const record = this.record();
    this.moduleId = Number(this.config()?.params?.['module_id']) || null;
    if (!record) return;
    this.name = String(record['name'] ?? '');
    this.company = record['only_with_contract'] === true;
    this.ambiance = record['ambiance'] === true;
    this.startedAt = String(record['started_at'] ?? '').slice(0, 10);
    this.endedAt = String(record['ended_at'] ?? '').slice(0, 10);
    this.places = record['offered_places'] ? String(record['offered_places']) : '';
    this.grades = record['minimum_grades'] !== null && record['minimum_grades'] !== undefined ? String(record['minimum_grades']) : '';
    this.day = (record['day_of_week'] as string | null) ?? null;
    this.description = String(record['description'] ?? '');
    this.moduleId = (record['module_id'] as number | null) ?? this.moduleId;
    this.groups.set(await this.api.all<Option>('class-groups').catch(() => []));
  }

  upper(value: string): string { return String(value ?? '').toLocaleUpperCase('pt-BR'); }
  digits(value: string): string { return String(value ?? '').replace(/\D/g, ''); }
  /** Média no formato 99.99 (máscara do legado). */
  grade(value: string): string {
    const digits = String(value ?? '').replace(/\D/g, '').slice(0, 4);
    return digits.length > 2 ? `${digits.slice(0, 2)}.${digits.slice(2)}` : digits;
  }

  setCompany(on: boolean): void {
    this.company = on;
    if (on) this.endedAt = ''; else this.day = null;
  }

  setAmbiance(on: boolean): void {
    this.ambiance = on;
    if (on) { this.endedAt = ''; this.day = null; }
  }

  async save(): Promise<void> {
    const record = this.record();
    const problems: Record<string, string> = {};
    if (this.name.trim().length < 10) problems['name'] = 'Você deve informar o nome da turma';
    if (!this.startedAt) problems['started_at'] = 'Informe da data de Início';
    if (this.endedAt && this.startedAt && this.endedAt < this.startedAt) problems['ended_at'] = 'O término não pode ser anterior ao início.';
    this.errors.set(problems);
    if (Object.keys(problems).length) return;

    const body: Record<string, unknown> = {
      name: this.name.trim(), only_with_contract: this.company, ambiance: this.ambiance,
      started_at: this.startedAt, ended_at: this.company || this.ambiance ? null : (this.endedAt || null),
      offered_places: this.places ? Number(this.places) : null, minimum_grades: this.grades ? Number(this.grades) : null,
      day_of_week: this.ambiance ? null : this.day, description: this.description || null, module_id: this.moduleId,
    };
    this.saving.set(true);
    this.error.set(null);
    try {
      let result: CrudRow;
      if (record) {
        result = await this.api.update<CrudRow>('classes', record['id'] as number, body);
      } else {
        const group = await this.api.get<CrudRow>(`class-groups/${this.moduleId}`);
        if (!group['course_id']) throw new Error('O grupo não tem curso: escolha o curso no grupo antes de cadastrar turmas.');
        result = await this.api.create<CrudRow>('classes', { ...body, course_id: group['course_id'] });
      }
      this.saved.emit(result);
      this.close();
    } catch (error: unknown) {
      this.errors.set(fieldErrors(error));
      this.error.set(error instanceof Error && !('status' in error) ? error.message : apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  clearError(key: string): void {
    if (this.errors()[key]) this.errors.update(({ [key]: _, ...rest }) => rest);
  }

  close(): void { this.aside.close('custom'); }
}

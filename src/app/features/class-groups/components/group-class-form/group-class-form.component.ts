import { PublicId } from '../../../../core/public-id';
import { Component, computed, inject, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/models/crud.models';
import { dateOf, dayOf, WEEKDAYS } from '../../class-dates';
import { GroupClassFormStore } from '../../states/group-class-form.store';

/**
 * "Cadastrar Turma" / "Atualizar Turma" do painel do grupo: nome (mín. 10 letras), empresa ou ambientação,
 * período (sem término para empresa/ambientação), vagas, média, dia da semana (empresa) e descrição; na
 * edição também o grupo. O grupo e o curso vêm do grupo aberto (`config.params.module_id`).
 *
 * É aberto pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-group-class-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, AlguresDatepickerComponent],
  providers: [GroupClassFormStore],
  templateUrl: './group-class-form.component.html',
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

  private readonly store = inject(GroupClassFormStore);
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
  moduleId: PublicId | null = null;
  readonly groups = this.store.groups;
  readonly saving = computed(() => this.store.form().saving);
  readonly error = computed(() => this.store.form().error);
  readonly errors = computed(() => this.store.form().errors);
  readonly clearError = this.store.clearError;

  ngOnInit(): void {
    const record = this.record();
    this.moduleId = (this.config()?.params?.['module_id'] as PublicId | undefined) || null;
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
    this.moduleId = (record['module_id'] as PublicId | null) ?? this.moduleId;
    void this.store.loadGroups();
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
    this.store.setErrors(problems);
    if (Object.keys(problems).length) return;

    const body: Record<string, unknown> = {
      name: this.name.trim(), only_with_contract: this.company, ambiance: this.ambiance,
      started_at: this.startedAt, ended_at: this.company || this.ambiance ? null : (this.endedAt || null),
      offered_places: this.places ? Number(this.places) : null, minimum_grades: this.grades ? Number(this.grades) : null,
      day_of_week: this.ambiance ? null : this.day, description: this.description || null, module_id: this.moduleId,
    };
    const result = await this.store.save(record ? String(record['id']) : null, this.moduleId, body);
    if (!result) return;
    this.saved.emit(result as CrudRow);
    this.close();
  }

  close(): void { this.aside.close('custom'); }
}

import { Component, computed, inject, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/models/crud.models';
import { PublicId } from '../../../../core/public-id';
import { dateOf, dayOf } from '../../../../shared/utils/datepicker-dates';
import { CLASS_WEEK_DAYS } from '../../configs/class-form.configs';
import { ClassFormStore } from '../../states/class-form.store';

const day = (value: unknown) => (value ? String(value).slice(0, 10) : '');

/**
 * "Cadastrar Turma" e "Atualizar Turma" do legado: nome (mínimo de 10 letras), curso, "Turma de Empresa?" e
 * "Turma de Ambientação?" (uma desliga a outra; as duas apagam e travam o término; a de empresa mostra o dia da
 * semana), período, nº de vagas, média, grupo e descrição. O curso não muda depois de criada: as atividades
 * socioeducativas da turma vêm dele (a v2 recusa a troca).
 *
 * É aberto pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-class-form',
  standalone: true,
  imports: [AlguresDatepickerComponent, FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  providers: [ClassFormStore],
  templateUrl: './class-form.component.html',
})
export class ClassFormComponent implements OnInit {
  readonly dateOf = dateOf;
  readonly dayOf = dayOf;
  readonly ui = ui;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly store = inject(ClassFormStore);
  private readonly aside = inject(AsideService);
  readonly days = CLASS_WEEK_DAYS;

  name = '';
  courseId: PublicId | null = null;
  onlyWithContract = false;
  ambiance = false;
  startedAt = '';
  endedAt = '';
  offeredPlaces: number | string | null = null;
  minimumGrades: number | string | null = null;
  dayOfWeek: string | null = null;
  moduleId: number | null = null;
  description = '';
  readonly courses = this.store.courses;
  readonly groups = this.store.groups;
  readonly saving = computed(() => this.store.form().saving);
  readonly error = computed(() => this.store.form().error ?? this.store.loadError());
  readonly errors = computed(() => this.store.form().errors);

  ngOnInit(): void {
    const record = this.record();
    if (record) {
      this.name = String(record['name'] ?? '');
      this.courseId = record['course_id'] ?? null;
      this.onlyWithContract = record['only_with_contract'] === true;
      this.ambiance = record['ambiance'] === true;
      this.startedAt = day(record['started_at']);
      this.endedAt = this.onlyWithContract || this.ambiance ? '' : day(record['ended_at']);
      this.offeredPlaces = record['offered_places'] || null;
      this.minimumGrades = record['minimum_grades'] ?? null;
      this.dayOfWeek = record['day_of_week'] ?? null;
      this.moduleId = record['module_id'] ?? null;
      this.description = String(record['description'] ?? '');
    }
    void this.store.loadOptions();
  }

  /** "Turma de Empresa?": apaga e trava o término, mostra o dia da semana e trava a ambientação. */
  setCompany(value: boolean): void {
    this.onlyWithContract = value;
    if (value) this.endedAt = '';
    else this.dayOfWeek = null;
  }

  /** "Turma de Ambientação?": apaga e trava o término e trava a de empresa. */
  setAmbiance(value: boolean): void {
    this.ambiance = value;
    if (value) {
      this.endedAt = '';
      this.dayOfWeek = null;
    }
  }

  clear(key: string): void { this.store.clearError(key); }

  private problems(): Record<string, string> {
    const problems: Record<string, string> = {};
    if (!this.name.trim() || this.name.trim().length < 10) problems['name'] = 'Você deve informar o nome da turma';
    if (!this.record() && !this.courseId) problems['course_id'] = 'Você deve informar um Curso.';
    if (!this.startedAt) problems['started_at'] = 'Informe da data de Início';
    else if (this.endedAt && this.endedAt < this.startedAt) problems['ended_at'] = 'O término não pode ser anterior ao início.';
    return problems;
  }

  async save(): Promise<void> {
    const problems = this.problems();
    this.store.setErrors(problems);
    if (Object.keys(problems).length) return;
    const number = (value: number | string | null) => (value === null || value === '' ? null : Number(value));
    const body: Record<string, unknown> = {
      name: this.name.trim().toUpperCase(), started_at: this.startedAt, ended_at: this.ambiance || this.onlyWithContract ? null : this.endedAt || null,
      only_with_contract: this.onlyWithContract, ambiance: this.ambiance, offered_places: number(this.offeredPlaces) ?? 0, minimum_grades: number(this.minimumGrades),
      day_of_week: this.onlyWithContract ? this.dayOfWeek : null, module_id: this.moduleId, description: this.description.trim() || null,
    };
    const record = this.record();
    if (!record) body['course_id'] = this.courseId;
    const saved = await this.store.save(record?.['id'] ?? null, body);
    if (!saved) return;
    this.saved.emit(saved as CrudRow);
    this.close();
  }

  close(): void { this.aside.close('custom'); }
}

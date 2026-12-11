import { ChangeDetectorRef, Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/models/crud.models';
import { dateOf, dayOf, WEEKDAYS } from '../../class-dates';
import { PublicId } from '../../../../core/public-id';
import { CLASS_LETTERS } from '../../configs/class-groups.configs';
import { Room } from '../../models/class-group-form.models';
import { ClassGroupFormStore } from '../../states/class-group-form.store';

/**
 * "Cadastrar Grupo" / "Editar Grupo" do legado. Na criação: curso, turma de empresa (dias da semana) ou de
 * ambientação, período e, com término, as letras das turmas; por atividade do curso, educador, carga em
 * minutos e temas. A v2 cria o grupo e as turmas juntos. Na edição: nome, "Evoluir para" e descrição.
 *
 * É aberto pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-class-group-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, AlguresDatepickerComponent],
  providers: [ClassGroupFormStore],
  templateUrl: './class-group-form.component.html',
})
export class ClassGroupFormComponent implements OnInit {
  readonly ui = ui;
  readonly textarea = 'w-full rounded-[7px] border border-line bg-card px-3 py-2 text-[12px] outline-none focus:border-unip';
  readonly weekdays = WEEKDAYS.slice(0, 5);
  readonly letters = CLASS_LETTERS;
  readonly dateOf = dateOf;
  readonly dayOf = dayOf;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly store = inject(ClassGroupFormStore);
  private readonly aside = inject(AsideService);
  private readonly changes = inject(ChangeDetectorRef);

  name = '';
  description = '';
  evolvesToId: PublicId | null = null;
  company = false;
  ambiance = false;
  days: string[] = [];
  startedAt = '';
  endedAt = '';
  classLetters: string[] = [];
  rooms: Record<number, Room> = {};
  readonly courseId = signal<PublicId | null>(null);
  readonly courses = this.store.courses;
  readonly subjects = this.store.subjects;
  readonly educators = this.store.educators;
  readonly lessons = this.store.lessonOptions;
  readonly groups = this.store.groups;
  readonly saving = computed(() => this.store.form().saving);
  readonly error = computed(() => this.store.form().error);
  readonly errors = computed(() => this.store.form().errors);
  readonly clearError = this.store.clearError;

  ngOnInit(): void {
    const record = this.record();
    if (!record) { void this.store.loadOptions(); return; }
    this.name = String(record['name'] ?? '');
    this.description = String(record['description'] ?? '');
    this.evolvesToId = (record['evolves_to_id'] as PublicId | null) ?? null;
    void this.store.loadGroups(String(record['id']));
  }

  upper(value: string): string { return String(value ?? '').toLocaleUpperCase('pt-BR'); }
  digits(value: string): string { return String(value ?? '').replace(/\D/g, ''); }

  /** Como o legado: ao escolher o curso aparecem as atividades dele, cada uma com educador, carga e temas. */
  async pickCourse(id: PublicId | null): Promise<void> {
    this.courseId.set(id ?? null);
    const subjects = await this.store.loadSubjects(id ?? null);
    this.rooms = Object.fromEntries(subjects.map(subject => [subject.id, this.rooms[subject.id] ?? { employee: null, workload: '', lessons: [] }]));
    this.changes.markForCheck();
  }

  setCompany(on: boolean): void {
    this.company = on;
    if (on) { this.endedAt = ''; this.classLetters = []; } else { this.days = []; }
  }

  setAmbiance(on: boolean): void {
    this.ambiance = on;
    if (on) { this.endedAt = ''; this.classLetters = []; }
  }

  /** Com término a turma vira "por letra": empresa e ambientação desligam. */
  setEnd(day: string): void {
    this.endedAt = day;
    if (day) { this.company = false; this.ambiance = false; this.days = []; } else { this.classLetters = []; }
  }

  async save(): Promise<void> {
    const record = this.record();
    const problems: Record<string, string> = {};
    if (!this.name.trim()) problems['name'] = 'Você deve informar o nome.';
    if (!record && this.endedAt && !this.classLetters.length) problems['class_letters'] = 'Informe a turmas';
    this.store.setErrors(problems);
    if (Object.keys(problems).length) return;

    const result = await this.store.save(record ? String(record['id']) : null,
      record ? { name: this.name.trim(), description: this.description, evolves_to_id: this.evolvesToId ?? null } : this.body());
    if (!result) return;
    this.saved.emit(result as CrudRow);
    this.close();
  }

  private body(): Record<string, unknown> {
    const course = this.courseId();
    return {
      name: this.name.trim(), description: this.description || null, course_id: course,
      ...(course ? {
        only_with_contract: this.company, ambiance: this.ambiance,
        started_at: this.startedAt || null, ended_at: this.endedAt || null,
        days_of_week: this.company ? this.days : [], class_letters: this.endedAt ? this.classLetters : [],
        classrooms: this.subjects().map(subject => {
          const room = this.rooms[subject.id];
          return { subject_id: subject.id, employee_id: room.employee ?? null, workload: room.workload ? Number(room.workload) : null, lesson_ids: room.lessons };
        }),
      } : {}),
    };
  }

  close(): void { this.aside.close('custom'); }
}

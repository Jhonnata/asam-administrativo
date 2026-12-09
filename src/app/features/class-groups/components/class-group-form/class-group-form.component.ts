import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/crud.models';
import { dateOf, dayOf, WEEKDAYS } from '../../class-dates';

interface Option { id: number; name: string }
interface CourseSubject { id: number; name: string }
interface Room { employee: number | null; workload: string; lessons: number[] }

const LETTERS = Array.from({ length: 26 }, (_, index) => String.fromCharCode(65 + index)).map(letter => ({ id: letter, text: `TURMA ${letter}` }));

/**
 * "Cadastrar Grupo" / "Editar Grupo" do legado. Na criação: curso, turma de empresa (dias da semana) ou de
 * ambientação, período e, com término, as letras das turmas; por atividade do curso, educador, carga em
 * minutos e temas. A v2 cria o grupo e as turmas juntos. Na edição: nome, "Evoluir para" e descrição.
 */
@Component({
  selector: 'app-class-group-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, AlguresDatepickerComponent],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" data-testid="crud-form" novalidate>
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        <div>
          <alg-input mode="floating-label" label="Nome *" name="name" maxlength="100" autocomplete="off" placeholder="Nome do grupo" [ngModel]="name" (ngModelChange)="name = upper($event); clearError('name')" data-testid="field-name" />
          @if (errors()['name']) {<div [class]="ui.fieldError">{{ errors()['name'] }}</div>}
        </div>
        @if (record()) {
          <alg-select-box mode="floating-label" label="Evoluir para" placeholder="Nenhum" dropdown-parent="body" [filter]="true" [data]="groups()" field-value="id" field-text="name" name="evolves" [(ngModel)]="evolvesToId" data-testid="field-evolves_to_id" />
        }
        <label>
          <span class="mb-1 block text-[10px] font-semibold uppercase tracking-[.045em] text-ink-3">Descrição</span>
          <textarea [class]="textarea" name="description" [rows]="record() ? 7 : 4" placeholder="Informe uma breve descrição." [(ngModel)]="description" data-testid="field-description"></textarea>
        </label>

        @if (!record()) {
          <fieldset class="grid gap-3 rounded-[10px] border border-line p-3">
            <alg-select-box mode="floating-label" label="Curso" placeholder="Procurar na base de dados" dropdown-parent="body" [filter]="true" [data]="courses()" field-value="id" field-text="name" name="course" [ngModel]="courseId()" (ngModelChange)="pickCourse($event)" data-testid="field-course_id" />
            <div class="grid grid-cols-2 gap-3 max-md:grid-cols-1">
              <alg-toggle-switch label="Turma de Empresa?" name="company" [disabled]="ambiance" [ngModel]="company" (ngModelChange)="setCompany($event)" data-testid="field-only_with_contract" />
              <alg-toggle-switch label="Turma de Ambientação?" name="ambiance" [disabled]="company" [ngModel]="ambiance" (ngModelChange)="setAmbiance($event)" data-testid="field-ambiance" />
            </div>
            @if (company) {
              <alg-select-box mode="floating-label" label="Dias da Semana" placeholder="Selecione" dropdown-parent="body" [multiple]="true" [data]="weekdays" field-value="id" field-text="text" name="days" [(ngModel)]="days" data-testid="field-days_of_week" />
            }
            <div class="grid grid-cols-2 gap-3 max-md:grid-cols-1">
              <div class="dp-float min-w-0"><span class="dp-label">Data Início</span><alg-datepicker [value]="dateOf(startedAt)" (valueChange)="startedAt = dayOf($event)" [clearable]="true" placeholder="dd/mm/aaaa" modal-parent="body" data-testid="field-started_at" /></div>
              <div class="dp-float min-w-0"><span class="dp-label">Data Término</span><alg-datepicker [value]="dateOf(endedAt)" (valueChange)="setEnd(dayOf($event))" [clearable]="true" placeholder="dd/mm/aaaa" modal-parent="body" data-testid="field-ended_at" /></div>
            </div>
            @if (endedAt) {
              <div>
                <alg-select-box mode="floating-label" label="Turmas *" placeholder="Selecione" dropdown-parent="body" [multiple]="true" [data]="letters" field-value="id" field-text="text" name="letters" [(ngModel)]="classLetters" (ngModelChange)="clearError('class_letters')" data-testid="field-class_letters" />
                @if (errors()['class_letters']) {<div [class]="ui.fieldError">{{ errors()['class_letters'] }}</div>}
              </div>
            }
          </fieldset>

          @for (subject of subjects(); track subject.id) {
            <fieldset class="grid gap-3 rounded-[10px] border border-line p-3" [attr.data-testid]="'classroom-' + subject.id">
              <div class="grid grid-cols-2 gap-3 max-md:grid-cols-1">
                <alg-select-box mode="floating-label" [label]="subject.name + ' | Educador'" placeholder="Selecione o Educador..." dropdown-parent="body" [filter]="true" [data]="educators()" field-value="id" field-text="name" [name]="'employee' + subject.id" [(ngModel)]="rooms[subject.id].employee" />
                <alg-input mode="floating-label" [label]="subject.name + ' | Carga Horária (minutos)'" [name]="'workload' + subject.id" inputmode="numeric" placeholder="Total em minutos 6hrs = 360" [ngModel]="rooms[subject.id].workload" (ngModelChange)="rooms[subject.id].workload = digits($event)" />
              </div>
              <alg-select-box mode="floating-label" [label]="subject.name + ' | Temas'" placeholder="Selecione os temas..." dropdown-parent="body" [multiple]="true" [filter]="true" [data]="lessons()" field-value="id" field-text="name" [name]="'lessons' + subject.id" [(ngModel)]="rooms[subject.id].lessons" />
            </fieldset>
          }
        }
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="save">{{ saving() ? 'Salvando…' : 'Continuar' }}</button>
      </div>
    </form>
  `,
})
export class ClassGroupFormComponent implements OnInit {
  readonly ui = ui;
  readonly textarea = 'w-full rounded-[7px] border border-line bg-card px-3 py-2 text-[12px] outline-none focus:border-unip';
  readonly weekdays = WEEKDAYS.slice(0, 5);
  readonly letters = LETTERS;
  readonly dateOf = dateOf;
  readonly dayOf = dayOf;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);

  name = '';
  description = '';
  evolvesToId: number | null = null;
  company = false;
  ambiance = false;
  days: string[] = [];
  startedAt = '';
  endedAt = '';
  classLetters: string[] = [];
  rooms: Record<number, Room> = {};
  readonly courseId = signal<number | null>(null);
  readonly courses = signal<(Option & { subjects?: CourseSubject[] })[]>([]);
  readonly subjects = signal<CourseSubject[]>([]);
  readonly educators = signal<Option[]>([]);
  readonly lessonRows = signal<Option[]>([]);
  readonly lessons = computed(() => this.lessonRows().map(lesson => ({ id: lesson.id, name: `${lesson.id} - ${lesson.name}` })));
  readonly groups = signal<Option[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

  async ngOnInit(): Promise<void> {
    const record = this.record();
    if (record) {
      this.name = String(record['name'] ?? '');
      this.description = String(record['description'] ?? '');
      this.evolvesToId = (record['evolves_to_id'] as number | null) ?? null;
      const groups = await this.api.all<CrudRow>('class-groups').catch(() => []);
      this.groups.set(groups.filter(group => group['id'] !== record['id'])
        .map(group => ({ id: Number(group['id']), name: `${group['name']}${group['course_name'] ? ` (${group['course_name']})` : ''}` })));
      return;
    }
    const [courses, educators, lessons] = await Promise.all([
      this.api.all<Option>('courses', { active: 1 }).catch(() => []),
      this.api.all<Option>('employees', { active: 1, designation_id: 4 }).catch(() => []),
      this.api.all<Option>('lessons', { active: 1 }).catch(() => []),
    ]);
    this.courses.set(courses);
    this.educators.set(educators);
    this.lessonRows.set(lessons);
  }

  upper(value: string): string { return String(value ?? '').toLocaleUpperCase('pt-BR'); }
  digits(value: string): string { return String(value ?? '').replace(/\D/g, ''); }

  /** Como o legado: ao escolher o curso aparecem as atividades dele, cada uma com educador, carga e temas. */
  async pickCourse(id: number | null): Promise<void> {
    this.courseId.set(id ?? null);
    this.subjects.set([]);
    if (!id) return;
    const subjects = await this.api.get<CourseSubject[]>(`courses/${id}/subjects`).catch(() => []);
    this.rooms = Object.fromEntries(subjects.map(subject => [subject.id, this.rooms[subject.id] ?? { employee: null, workload: '', lessons: [] }]));
    this.subjects.set(subjects);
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
    this.errors.set(problems);
    if (Object.keys(problems).length) return;

    this.saving.set(true);
    this.error.set(null);
    try {
      const result = record
        ? await this.api.update<CrudRow>('class-groups', record['id'] as number, { name: this.name.trim(), description: this.description, evolves_to_id: this.evolvesToId ?? null })
        : await this.api.create<CrudRow>('class-groups', this.body());
      this.saved.emit(result);
      this.close();
    } catch (error: unknown) {
      this.errors.set(fieldErrors(error));
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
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

  clearError(key: string): void {
    if (this.errors()[key]) this.errors.update(({ [key]: _, ...rest }) => rest);
  }

  close(): void { this.aside.close('custom'); }
}

import { ChangeDetectorRef, Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudOption } from '../../../crud/crud.models';
import { PublicId } from '../../../../core/public-id';

type Row = Record<string, any>;

/**
 * "Gerar Lista de Presença" e "Editar" do overview (`overview.addAttendanceSheet` / `editAttendanceSheet`): é evento?
 * (lista avulsa com nome), contabiliza presença no curso, o tema (das atividades socioeducativas da turma), matricular
 * os inscritos e a data do encontro.
 */
@Component({
  selector: 'app-attendance-sheet-form',
  standalone: true,
  imports: [FormsModule, SelectBox],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" novalidate data-testid="sheet-form">
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        <div class="flex flex-wrap gap-5 text-[12.5px] text-ink">
          <label class="inline-flex items-center gap-2"><input type="checkbox" class="size-4 accent-unip" name="event" [(ngModel)]="event" [disabled]="!!record()" data-testid="sheet-event" /> É evento?</label>
          <label class="inline-flex items-center gap-2"><input type="checkbox" class="size-4 accent-unip" name="stats" [(ngModel)]="countInStats" data-testid="sheet-stats" /> Contabiliza presença no curso</label>
        </div>
        @if (event) {
          <div>
            <label [class]="ui.fieldLabel" for="sheet-title">Nome do evento *</label>
            <input id="sheet-title" class="h-9 w-full rounded-md border border-line bg-surface px-3 text-[13px] text-ink outline-none focus:border-unip" name="title" [(ngModel)]="title" maxlength="255" data-testid="sheet-title" />
          </div>
          <div>
            <alg-select-box mode="floating-label" label="Atividade Socioeducativa *" placeholder="Selecione..." dropdown-parent="body" [filter]="true" [disabled]="!!record()"
                            [data]="classrooms()" field-value="id" field-text="text" name="classroom" [(ngModel)]="classroomId" data-testid="sheet-classroom" />
          </div>
        } @else {
          <div>
            <alg-select-box mode="floating-label" label="Selecionar Tema *" placeholder="Selecione..." dropdown-parent="body" [filter]="true"
                            [data]="lessons()" field-value="id" field-text="text" name="lesson" [(ngModel)]="lessonKey" data-testid="sheet-lesson" />
          </div>
        }
        <label class="inline-flex items-center gap-2 text-[12.5px] text-ink">
          <input type="checkbox" class="size-4 accent-unip" name="enroll" [(ngModel)]="enroll" data-testid="sheet-enroll" />
          {{ record() ? 'Matrícula automática dos inscritos' : 'Matricular os inscritos da turma nesta lista' }}
        </label>
        <div>
          <label [class]="ui.fieldLabel" for="sheet-date">Data *</label>
          <input id="sheet-date" type="date" class="h-9 w-full rounded-md border border-line bg-surface px-3 text-[13px] text-ink outline-none focus:border-unip" name="date" [(ngModel)]="date" data-testid="sheet-date" />
        </div>
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="aside.close('custom')">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="sheet-save">{{ saving() ? 'Salvando…' : 'Continuar' }}</button>
      </div>
    </form>
  `,
})
export class AttendanceSheetFormComponent implements OnInit {
  readonly ui = ui;
  readonly classId = input.required<PublicId>();
  /** Lista em edição (como vem de `attendance-sheets`). */
  readonly record = input<Row | null>(null);
  readonly changed = output<void>();
  readonly aside = inject(AsideService);
  private readonly api = inject(ApiResource);
  private readonly changes = inject(ChangeDetectorRef);

  event = false;
  countInStats = true;
  title = '';
  classroomId: number | null = null;
  /** "sala:tema", porque o mesmo tema pode estar em duas atividades. */
  lessonKey: string | null = null;
  enroll = true;
  date = '';
  readonly lessons = signal<CrudOption[]>([]);
  readonly classrooms = signal<CrudOption[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    const sheet = this.record();
    if (sheet) {
      this.event = sheet['kind'] === 'avulsa';
      this.countInStats = Boolean(sheet['count_in_stats']);
      this.title = sheet['title'] ?? '';
      this.classroomId = sheet['classroom_id'];
      this.lessonKey = sheet['lesson_id'] ? `${sheet['classroom_id']}:${sheet['lesson_id']}` : null;
      this.enroll = Boolean(sheet['automatic_enrollment']);
      this.date = String(sheet['date'] ?? '').slice(0, 10);
    }
    try {
      const [lessons, rooms] = await Promise.all([
        this.api.get<Row[]>(`classes/${this.classId()}/lessons`),
        this.api.get<Row[]>(`classes/${this.classId()}/classrooms`),
      ]);
      this.lessons.set(lessons.map(row => ({ id: `${row['classroom_id']}:${row['lesson_id'] ?? row['id']}`, text: `${row['subject_name'] ?? ''} | ${row['name']}` })));
      this.classrooms.set(rooms.map(room => ({ id: room['id'], text: room['subject_name'] })));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
    this.changes.markForCheck();
  }

  async save(): Promise<void> {
    const [classroom, lesson] = (this.lessonKey ?? '').split(':').map(Number);
    if (!this.date) { this.error.set('Informe a data do encontro.'); return; }
    if (this.event && (!this.title.trim() || !this.classroomId)) { this.error.set('Informe o nome do evento e a atividade socioeducativa.'); return; }
    if (!this.event && !lesson) { this.error.set('Selecione o tema.'); return; }
    this.saving.set(true);
    this.error.set(null);
    try {
      const sheet = this.record();
      if (sheet) {
        await this.api.update('attendance-sheets', sheet['id'], {
          date: this.date, count_in_stats: this.countInStats, automatic_enrollment: this.enroll,
          ...(this.event ? { title: this.title.trim() } : { lesson_id: lesson }),
        });
      } else {
        await this.api.create('attendance-sheets', this.event
          ? { kind: 'avulsa', class_id: this.classId(), classroom_id: this.classroomId, title: this.title.trim(), date: this.date, count_in_stats: this.countInStats, enroll_subscribers: this.enroll }
          : { kind: 'lesson', class_id: this.classId(), classroom_id: classroom, lesson_id: lesson, date: this.date, count_in_stats: this.countInStats, enroll_subscribers: this.enroll });
      }
      this.changed.emit();
      this.aside.close('custom');
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
      this.changes.markForCheck();
    }
  }
}

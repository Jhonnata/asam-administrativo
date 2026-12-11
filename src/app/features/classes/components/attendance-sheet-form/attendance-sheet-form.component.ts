import { Component, inject, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, AsideService, SelectBox } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { PublicId } from '../../../../core/public-id';
import { dateOf, dayOf } from '../../../../shared/utils/datepicker-dates';
import { Row } from '../../models/attendance-sheet-form.models';
import { AttendanceSheetFormStore } from '../../states/attendance-sheet-form.store';

/**
 * "Gerar Lista de Presença" e "Editar" do overview (`overview.addAttendanceSheet` / `editAttendanceSheet`): é evento?
 * (lista avulsa com nome), contabiliza presença no curso, o tema (das atividades socioeducativas da turma), matricular
 * os inscritos e a data do encontro.
 *
 * É aberto num painel lateral, por isso tem a própria store.
 */
@Component({
  selector: 'app-attendance-sheet-form',
  standalone: true,
  imports: [AlguresDatepickerComponent, FormsModule, SelectBox],
  providers: [AttendanceSheetFormStore],
  templateUrl: './attendance-sheet-form.component.html',
})
export class AttendanceSheetFormComponent implements OnInit {
  readonly dateOf = dateOf;
  readonly dayOf = dayOf;
  readonly ui = ui;
  readonly classId = input.required<PublicId>();
  /** Lista em edição (como vem de `attendance-sheets`). */
  readonly record = input<Row | null>(null);
  readonly changed = output<void>();
  readonly aside = inject(AsideService);
  private readonly store = inject(AttendanceSheetFormStore);

  event = false;
  countInStats = true;
  title = '';
  classroomId: PublicId | null = null;
  /** "sala:tema", porque o mesmo tema pode estar em duas atividades. */
  lessonKey: string | null = null;
  enroll = true;
  date = '';
  readonly lessons = this.store.lessons;
  readonly classrooms = this.store.classrooms;
  readonly saving = this.store.saving;
  readonly error = this.store.error;

  ngOnInit(): void {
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
    void this.store.load(this.classId());
  }

  async save(): Promise<void> {
    const [classroom, lesson] = (this.lessonKey ?? '').split(':').map(Number);
    if (!this.date) { this.store.setError('Informe a data do encontro.'); return; }
    if (this.event && (!this.title.trim() || !this.classroomId)) { this.store.setError('Informe o nome do evento e a atividade socioeducativa.'); return; }
    if (!this.event && !lesson) { this.store.setError('Selecione o tema.'); return; }
    const sheet = this.record();
    const common = { date: this.date, count_in_stats: this.countInStats };
    const body = sheet
      ? { ...common, automatic_enrollment: this.enroll, ...(this.event ? { title: this.title.trim() } : { lesson_id: lesson }) }
      : this.event
        ? { ...common, kind: 'avulsa', class_id: this.classId(), classroom_id: this.classroomId, title: this.title.trim(), enroll_subscribers: this.enroll }
        : { ...common, kind: 'lesson', class_id: this.classId(), classroom_id: classroom, lesson_id: lesson, enroll_subscribers: this.enroll };
    if (!await this.store.save(sheet?.['id'] ?? null, body)) return;
    this.changed.emit();
    this.aside.close('custom');
  }
}

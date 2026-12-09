import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../core/api-error';
import { AutocompleteComponent, AutocompleteOption } from '../../../shared/components/autocomplete/autocomplete.component';
import { MessageCardComponent } from '../../../shared/components/message-card/message-card.component';
import { RichTextComponent } from '../../../shared/components/rich-text/rich-text.component';
import { ui } from '../../../shared/ui/tw';
import { InterviewHistoryComponent } from '../interview-history/interview-history.component';
import { InterviewTagsComponent } from '../interview-tags/interview-tags.component';
import { INTERVIEW_RETURNS, INTERVIEW_TYPES } from '../models/interview.constants';
import { ymd } from '../models/interview.dates';
import { Interview, InterviewForm, InterviewPayload, InterviewReturn, ProcessSchedule } from '../models/interview.models';
import { InterviewService } from '../services/interview.service';

const NEW_INTERVIEW: InterviewForm = {
  subject: '', type: 'presencial', attendance_date: '', url: '', tag: 'purple', description: '', note: '', follow_up: '',
  attended: false, info_status: null, send_email: true, show_to_apprentice: false, show_in_record: false,
};

/** "2026-03-10 14:00:00" → "2026-03-10T14:00", o formato que o formulário usa. */
const toFormDate = (value: string | null | undefined): string => (value ?? '').replace(' ', 'T').slice(0, 16);

/**
 * Formulário de entrevista no painel lateral, nos três usos:
 * - editar (`interviewId`): abre na hora, mostra o carregamento e depois os campos;
 * - novo agendamento (`date`): escolhe o candidato ou aprendiz;
 * - agendamento da triagem (`schedule`): a mesma entrevista para as inscrições escolhidas.
 */
@Component({
  selector: 'app-interview-form',
  standalone: true,
  imports: [
    FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, AlguresDatepickerComponent,
    AutocompleteComponent, MessageCardComponent, RichTextComponent, InterviewHistoryComponent, InterviewTagsComponent,
  ],
  templateUrl: './interview-form.component.html',
  styleUrl: './interview-form.component.css',
})
export class InterviewFormComponent implements OnInit {
  readonly interviewId = input<string | null>(null);
  readonly date = input<string | null>(null);
  readonly schedule = input<ProcessSchedule | null>(null);
  readonly saved = output<Interview>();

  readonly ui = ui;
  readonly types = INTERVIEW_TYPES;
  readonly returns = INTERVIEW_RETURNS;

  readonly form = signal<InterviewForm>(NEW_INTERVIEW);
  readonly record = signal<Interview | null>(null);
  readonly person = signal<AutocompleteOption | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly editingMessage = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

  private readonly service = inject(InterviewService);
  private readonly aside = inject(AsideService);

  readonly isEdit = computed(() => this.interviewId() !== null);
  readonly isNew = computed(() => !this.isEdit() && !this.schedule());
  readonly isOnline = computed(() => this.form().type === 'online');

  /** A mensagem que já veio preenchida fica recolhida; vazia, o editor precisa estar à vista. */
  readonly collapsesMessage = computed(() => Boolean(this.record()?.description?.trim()));
  readonly showsEditor = computed(() => !this.collapsesMessage() || this.editingMessage() || Boolean(this.errors()['description']));

  readonly messageLabel = computed(() => {
    if (this.isEdit()) return 'Mensagem do e-mail';
    return this.schedule() ? 'Mensagem (vai no corpo do e-mail)' : 'Descrição';
  });

  readonly valid = computed(() => {
    const form = this.form();
    const hasPerson = !this.isNew() || this.person() !== null;
    return hasPerson && Boolean(form.subject.trim() && form.attendance_date && form.description.trim());
  });

  readonly searchPeople = (term: string) => this.service.searchPeople(term);

  ngOnInit(): void {
    if (this.isEdit()) {
      void this.load(this.interviewId()!);
      return;
    }
    this.form.set({ ...NEW_INTERVIEW, subject: this.schedule()?.subject ?? '', attendance_date: toFormDate(this.date()) });
  }

  private async load(id: string): Promise<void> {
    this.loading.set(true);
    try {
      const record = await this.service.find(id);
      this.record.set(record);
      this.form.set(this.fromRecord(record));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  private fromRecord(record: Interview): InterviewForm {
    return {
      subject: record.subject ?? '',
      type: record.type ?? null,
      attendance_date: toFormDate(record.attendance_date),
      url: record.url ?? '',
      tag: record.tag ?? '',
      description: record.description ?? '',
      note: record.note ?? '',
      follow_up: record.follow_up ?? '',
      attended: Boolean(record.attended),
      info_status: record.info_status ?? null,
      send_email: Boolean(record.send_email),
      show_to_apprentice: Boolean(record.show_to_apprentice),
      show_in_record: Boolean(record.show_in_record),
    };
  }

  set<K extends keyof InterviewForm>(key: K, value: InterviewForm[K]): void {
    this.form.update(form => ({ ...form, [key]: value }));
  }

  /** Clicar no retorno já marcado desmarca. */
  toggleReturn(value: InterviewReturn): void {
    this.set('info_status', this.form().info_status === value ? null : value);
  }

  get day(): Date | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(this.form().attendance_date);
    return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
  }

  get time(): string {
    return this.form().attendance_date.slice(11, 16);
  }

  setDay(day: Date | null): void {
    this.set('attendance_date', day ? `${ymd(day)}T${this.time || '08:00'}` : '');
  }

  setTime(time: string): void {
    if (this.day) this.set('attendance_date', `${ymd(this.day)}T${time || '00:00'}`);
  }

  async save(): Promise<void> {
    this.saving.set(true);
    this.error.set(null);
    this.errors.set({});
    try {
      this.saved.emit(await this.send(this.payload()));
      this.close();
    } catch (error: unknown) {
      this.errors.set(fieldErrors(error));
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  private send(body: InterviewPayload): Promise<Interview> {
    const schedule = this.schedule();
    if (schedule) return this.service.createForProcess(schedule.processId, body);
    return this.isEdit() ? this.service.update(this.interviewId()!, body) : this.service.create(body);
  }

  /** Só vai o que o formulário mostrou. */
  private payload(): InterviewPayload {
    const form = this.form();
    const body: InterviewPayload = {
      subject: form.subject.trim(),
      type: form.type || null,
      attendance_date: form.attendance_date ? `${form.attendance_date.replace('T', ' ')}:00` : null,
      tag: form.tag,
      description: form.description.trim(),
      send_email: form.send_email,
    };

    if (this.isOnline()) body.url = form.url.trim() || null;
    /* Deixou de ser online: o link antigo não pode ficar escondido no cadastro. */
    else if (this.record()?.type === 'online') body.url = null;

    if (this.isEdit()) {
      body.attended = form.attended;
      body.info_status = form.info_status;
      body.follow_up = form.follow_up.trim() || null;
      body.show_to_apprentice = form.show_to_apprentice;
      body.show_in_record = form.show_in_record;
      if (form.attended) body.note = form.note.trim() || null;
    }

    const schedule = this.schedule();
    if (schedule) {
      body.enrollments = schedule.enrollments;
      if (schedule.stepId) body.step_id = schedule.stepId;
    }

    const person = this.person();
    if (this.isNew() && person) {
      body[person.kind === 'apprentice' ? 'apprentice_ids' : 'applicant_ids'] = [Number(person.id)];
    }

    return body;
  }

  close(): void {
    this.aside.close('custom');
  }
}

import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, AlguresTimepickerComponent, AsideService, InputComponent, SelectBox, ToggleSwitchComponent, RichTextComponent, PillSelectComponent } from '@algures/components';
import { AutocompleteComponent, AutocompleteOption } from '../../../../shared/components/autocomplete/autocomplete.component';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { AuthStore } from '../../../auth/states/auth.store';
import { PublicId } from '../../../../core/public-id';
import { MessageCardComponent } from '../../../../shared/components/message-card/message-card.component';
import { ui } from '../../../../shared/ui/tw';
import { InterviewHistoryComponent } from '../interview-history/interview-history.component';
import { InterviewTagsComponent } from '../interview-tags/interview-tags.component';
import { InterviewRecipientsComponent } from '../interview-recipients/interview-recipients.component';
import { AGENDA_HOURS, ATTENDANCE_OPTIONS, INTERVIEW_RETURNS, INTERVIEW_TYPES } from '../../configs/interview.configs';
import { ymd } from '../../models/interview.dates';
import { Interview, InterviewForm, InterviewPayload, ProcessSchedule } from '../../models/interview.models';
import { EMPTY_RECIPIENTS, InterviewRecipients, recipientsReady, splitEmails } from '../../models/interview.recipients';
import { InterviewFormStore } from '../../states/interview-form.store';

const NEW_INTERVIEW: InterviewForm = {
  subject: '', type: 'presencial', attendance_date: '', url: '', tag: 'purple', description: '', note: '', follow_up: '',
  attended: false, info_status: null, send_email: true, show_to_apprentice: true, show_in_record: true,
};

/** "2026-03-10 14:00:00" → "2026-03-10T14:00", o formato que o formulário usa. */
const toFormDate = (value: string | null | undefined): string => (value ?? '').replace(' ', 'T').slice(0, 16);

/**
 * Formulário de entrevista no painel lateral, nos três usos:
 * - editar (`interviewId`): abre na hora, mostra o carregamento e depois os campos;
 * - novo agendamento (`date`): escolhe quem vai (várias pessoas ou e-mails avulsos), empresa e cópia;
 * - agendamento da triagem (`schedule`): a mesma entrevista para as inscrições escolhidas.
 *
 * É aberto num painel lateral, por isso tem a própria store.
 */
@Component({
  selector: 'app-interview-form',
  standalone: true,
  imports: [
    FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, AlguresDatepickerComponent, AlguresTimepickerComponent,
    AutocompleteComponent, MessageCardComponent, RichTextComponent, PillSelectComponent, InterviewHistoryComponent, InterviewTagsComponent,
    InterviewRecipientsComponent,
  ],
  providers: [InterviewFormStore],
  templateUrl: './interview-form.component.html',
  styleUrl: './interview-form.component.css',
})
export class InterviewFormComponent implements OnInit {
  readonly interviewId = input<string | null>(null);
  readonly date = input<string | null>(null);
  readonly schedule = input<ProcessSchedule | null>(null);
  readonly saved = output<Interview>();
  readonly removed = output<void>();

  readonly ui = ui;
  readonly types = INTERVIEW_TYPES;
  readonly returns = INTERVIEW_RETURNS;
  readonly attendance = ATTENDANCE_OPTIONS;
  private readonly store = inject(InterviewFormStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly auth = inject(AuthStore);

  readonly form = signal<InterviewForm>(NEW_INTERVIEW);
  readonly recipients = signal<InterviewRecipients>(EMPTY_RECIPIENTS);
  /** Na edição: a pessoa da entrevista, que pode ser trocada por outra do mesmo tipo. */
  readonly person = signal<AutocompleteOption | null>(null);
  readonly partner = signal<PublicId | null>(null);
  /** Marcado na edição da triagem: ao salvar, aprova na etapa e manda para a seguinte. */
  readonly advance = signal(false);
  readonly editingMessage = signal(false);
  readonly record = this.store.record;
  readonly loading = this.store.loading;
  readonly saving = this.store.saving;
  readonly error = this.store.error;
  readonly errors = this.store.errors;
  readonly history = this.store.history;
  readonly partners = this.store.partners;

  readonly today = new Date(new Date().setHours(0, 0, 0, 0));
  readonly hours = AGENDA_HOURS;

  readonly isEdit = computed(() => this.interviewId() !== null);
  readonly isNew = computed(() => !this.isEdit() && !this.schedule());
  readonly isOnline = computed(() => this.form().type === 'online');
  readonly enrollment = computed(() => this.record()?.enrollment_number ?? null);
  /** Agenda geral: o que não nasceu na triagem. */
  readonly isGeneral = computed(() => !this.schedule() && !this.enrollment());

  readonly canChangePerson = computed(() => {
    const record = this.record();
    return this.isEdit() && !this.enrollment() && Boolean(record?.applicant_id || record?.apprentice_id);
  });

  /** Empresa é só de aprendiz (ou de e-mail avulso). */
  readonly showsPartner = computed(() => {
    if (!this.isGeneral()) return false;
    if (this.isEdit()) return this.record() !== null && this.record()!.person?.kind !== 'applicant';
    const { mode, people } = this.recipients();
    return mode === 'email' || people[0]?.kind !== 'applicant';
  });

  readonly canDelete = computed(() => this.isEdit() && this.auth.can()('interviews', 'delete'));
  readonly canAdvance = computed(() => this.isEdit() && Boolean(this.enrollment()) && !this.record()?.step_approved);

  private readonly dateChanged = computed(() => this.form().attendance_date !== toFormDate(this.record()?.attendance_date));

  /** O que impede a data escolhida; só vale para data nova ou mudada. */
  readonly dateProblem = computed(() => {
    const value = this.form().attendance_date;
    if (!value || (this.isEdit() && !this.dateChanged())) return '';
    if (!this.isEdit() && value.slice(0, 10) < ymd(this.today)) return 'Não é possível agendar em um dia anterior a hoje.';
    const time = value.slice(11, 16);
    if (this.isGeneral() && (time < AGENDA_HOURS.from || time > AGENDA_HOURS.to || Number(time.slice(3)) % AGENDA_HOURS.step !== 0)) {
      return `Escolha um horário entre ${AGENDA_HOURS.from} e ${AGENDA_HOURS.to}, de meia em meia hora.`;
    }
    return '';
  });

  /** A mensagem que já veio preenchida fica recolhida; vazia, o editor precisa estar à vista. */
  readonly collapsesMessage = computed(() => Boolean(this.record()?.description?.trim()));
  readonly showsEditor = computed(() => !this.collapsesMessage() || this.editingMessage() || Boolean(this.errors()['description']));

  readonly messageLabel = computed(() => {
    if (this.isEdit()) return 'Mensagem do e-mail';
    return this.schedule() ? 'Mensagem (vai no corpo do e-mail)' : 'Descrição';
  });

  readonly valid = computed(() => {
    const form = this.form();
    if (this.isNew() && !recipientsReady(this.recipients())) return false;
    if (this.canChangePerson() && !this.person()) return false;
    return !this.dateProblem() && Boolean(form.subject.trim() && form.type && form.attendance_date && form.description.trim());
  });

  readonly searchPeople = (term: string) => this.store.searchPeople(term);
  readonly searchSameKind = async (term: string) => {
    const kind = this.record()?.person?.kind;
    return (await this.store.searchPeople(term)).filter(option => option.kind === kind);
  };

  ngOnInit(): void {
    if (this.isEdit()) {
      void this.load(this.interviewId()!);
      return;
    }
    this.form.set({ ...NEW_INTERVIEW, subject: this.schedule()?.subject ?? '', attendance_date: toFormDate(this.date()) });
    if (this.isNew()) void this.store.loadPartners();
  }

  private async load(id: string): Promise<void> {
    const record = await this.store.load(id);
    if (!record) return;
    this.form.set(this.fromRecord(record));
    const personId = record.apprentice_id ?? record.applicant_id;
    if (personId) this.person.set({ id: personId, text: record.person?.name ?? '', kind: record.person?.kind });
    this.partner.set(record.partner?.id ?? null);
    if (this.showsPartner()) void this.store.loadPartners();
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
    const saved = await this.store.save(this.interviewId(), this.schedule(), this.payload(), this.advance());
    if (!saved) return;
    this.saved.emit(saved);
    this.close();
  }

  async remove(): Promise<void> {
    const name = this.record()?.person?.name ?? this.record()?.person?.email ?? this.form().subject;
    const confirmed = await this.confirm.ask({ title: 'Excluir entrevista', message: `Excluir a entrevista de ${name}? Ela sai da agenda.`, confirmLabel: 'Excluir', danger: true });
    if (!confirmed || !await this.store.remove(this.interviewId()!)) return;
    this.removed.emit();
    this.close();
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
      if (form.attended) body.note = form.note.trim() || null;
      /* "Avisar por e-mail" decide se a mudança de data gera aviso. */
      body.notify = form.send_email;
      if (this.dateChanged()) body.rescheduled = true;

      const person = this.person();
      const record = this.record();
      if (this.canChangePerson() && person && person.id !== (record?.apprentice_id ?? record?.applicant_id)) {
        body[person.kind === 'apprentice' ? 'apprentice_id' : 'applicant_id'] = String(person.id);
      }
      if (this.showsPartner() && this.partner() !== (record?.partner?.id ?? null)) body.partner_id = this.partner();
    }

    body.show_to_apprentice = form.show_to_apprentice;
    body.show_in_record = form.show_in_record;

    const schedule = this.schedule();
    if (schedule) {
      body.enrollments = schedule.enrollments;
      if (schedule.stepId) body.step_id = schedule.stepId;
    }

    if (this.isNew()) this.addRecipients(body);

    return body;
  }

  private addRecipients(body: InterviewPayload): void {
    const { mode, people, emails, cc } = this.recipients();
    if (mode === 'email') body.emails = splitEmails(emails);
    else body[people[0].kind === 'apprentice' ? 'apprentice_ids' : 'applicant_ids'] = people.map(person => String(person.id));
    if (cc.trim()) body.cc = splitEmails(cc);
    if (this.showsPartner() && this.partner()) body.partner_id = this.partner();
  }

  close(): void {
    this.aside.close('custom');
  }
}

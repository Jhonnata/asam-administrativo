import { Component, computed, inject, input, OnInit, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AsideService } from '@algures/components';
import { initials, shortDate } from '../../../../core/format';
import { PublicId } from '../../../../core/public-id';
import { SafeHtmlPipe } from '../../../../shared/pipes/safe-html.pipe';
import { tag, ui } from '../../../../shared/ui/tw';
import { ENROLMENT_STATUS, GENDER_LABEL } from '../../configs/subscribers.configs';
import { Subscriber, SubscriberStep } from '../../models/subscriber-profile.models';
import { printPersonality } from '../../selection-exports';
import { mbtiType, personalityBars, personalityTexts, whatsappUrl } from '../../selection.utils';
import { SubscriberActions } from '../../services/subscriber-actions.service';
import { SubscriberProfileStore } from '../../states/subscriber-profile.store';
import { ApplicantDetailsComponent } from '../applicant-details/applicant-details.component';

/**
 * Ficha do inscrito ("Ver Informações" do Gerenciar inscrições do admin antigo): dados e contato, gênero e nascimento da
 * inscrição (só leitura), etapas com quem aprovou ou reprovou e as ações da etapa, entrevistas, outros processos e os
 * resultados dos testes de conhecimento (com as respostas) e de personalidade.
 *
 * É aberta num painel lateral pela lista de inscritos, por isso tem a própria store.
 */
@Component({
  selector: 'app-subscriber-profile',
  standalone: true,
  imports: [RouterLink, ApplicantDetailsComponent, SafeHtmlPipe],
  providers: [SubscriberProfileStore],
  templateUrl: './subscriber-profile.component.html',
})
export class SubscriberProfileComponent implements OnInit {
  readonly ui = ui;
  readonly tag = tag;
  readonly initials = initials;
  readonly caption = 'm-0 text-[10.5px] font-semibold uppercase tracking-[.045em] text-ink-3';

  readonly processId = input.required<PublicId>();
  readonly subscriber = input.required<Subscriber>();
  readonly canDecide = input(false);
  readonly changed = output<void>();

  private readonly store = inject(SubscriberProfileStore);
  private readonly aside = inject(AsideService);
  private readonly actions = inject(SubscriberActions);

  readonly error = this.store.error;
  readonly notice = this.store.notice;
  readonly busy = this.store.busy;
  readonly answers = this.store.answers;
  readonly toggleAnswers = this.store.toggleAnswers;
  readonly person = this.store.person;
  readonly togglePerson = this.store.togglePerson;
  readonly mbti = mbtiType;
  readonly bars = personalityBars;
  readonly texts = personalityTexts;
  readonly print = printPersonality;

  /** A ficha mostrada: a da lista e, depois de cada ação, a recarregada da API. */
  readonly current = computed(() => this.store.subscriber() ?? this.subscriber());
  readonly status = computed(() => this.statusOf(this.current().status));
  readonly whatsapp = computed(() => whatsappUrl(this.current().applicant.cell_phone));
  readonly interviewGroups = computed(() => [
    { label: 'Aberta', tone: 'b', items: this.current().interviews.opened },
    { label: 'Finalizada', tone: 'g', items: this.current().interviews.finished },
  ]);
  ngOnInit(): void { this.store.setContext(this.processId()); }

  statusOf(status: string): { label: string; tone: string } { return ENROLMENT_STATUS[status] ?? { label: status, tone: 'n' }; }
  date(value: unknown, withTime = false): string { return value ? shortDate(value, withTime) : '—'; }
  genderLabel(value: string | null): string { return value ? GENDER_LABEL[value] ?? value : '—'; }
  stepTone(step: SubscriberStep): string { return step.approved ? 'bg-teal-pale text-teal' : step.disapproved ? 'bg-bad-bg text-bad' : step.passed ? 'bg-unip-light text-unip' : 'bg-chip text-ink-3'; }

  schedule(step: SubscriberStep): void { this.actions.schedule(this.processId(), step, [this.current().number], () => this.changed.emit()); }

  approve(step: SubscriberStep): Promise<void> {
    const next = this.current().steps.find(item => item.order > step.order) ?? null;
    return this.run(() => this.actions.approve(this.processId(), step, [this.current().number], next, () => this.changed.emit()));
  }

  disapprove(step: SubscriberStep): Promise<void> {
    return this.run(() => this.actions.disapprove(this.processId(), step, [this.current().number], () => this.changed.emit()));
  }

  close(): void { this.aside.close('custom'); }

  private async run(action: () => Promise<string | null>): Promise<void> {
    await this.store.run(this.current().number, action, () => this.changed.emit());
  }
}

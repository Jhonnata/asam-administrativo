import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AsideService, EAsideCustomSize } from '@algures/components';
import {
  AsamCalendarComponent, AsamCalendarEvent, AsamCalendarMenu, AsamCalendarMore, AsamCalendarMove,
} from '../../../shared/components/asam-calendar/asam-calendar.component';
import { LayoutStore } from '../../../shared/layouts/admin/states/layout.store';
import { ui } from '../../../shared/ui/tw';
import { AuthStore } from '../../auth/states/auth.store';
import { InterviewCardComponent } from '../interview-card/interview-card.component';
import { InterviewDayListComponent } from '../interview-day-list/interview-day-list.component';
import { InterviewFiltersComponent } from '../interview-filters/interview-filters.component';
import { InterviewFormComponent } from '../interview-form/interview-form.component';
import { InterviewMenuComponent, InterviewMenuState } from '../interview-menu/interview-menu.component';
import { hourOf, stamp, ymd } from '../models/interview.dates';
import { InterviewData } from '../models/interview.models';
import { InterviewCalendarStore } from '../states/interview-calendar.store';

/**
 * Agenda de entrevistas no calendário do ASAM (mês, semana, dia e ano). A tela junta os filtros, o calendário e o menu
 * do botão direito e abre o painel lateral; os dados ficam no `InterviewCalendarStore`. O menu do sistema fica recolhido
 * enquanto a agenda está aberta.
 */
@Component({
  selector: 'app-interview-calendar',
  standalone: true,
  imports: [AsamCalendarComponent, InterviewCardComponent, InterviewFiltersComponent, InterviewMenuComponent],
  providers: [InterviewCalendarStore],
  templateUrl: './interview-calendar.component.html',
  styleUrl: './interview-calendar.component.css',
})
export class InterviewCalendarComponent {
  private readonly route = inject(ActivatedRoute).snapshot;
  private readonly aside = inject(AsideService);
  private readonly auth = inject(AuthStore);

  readonly ui = ui;
  readonly store = inject(InterviewCalendarStore);
  /** Na agenda da triagem a lista é de um processo seletivo e pode ser filtrada por etapa. */
  readonly byProcess = this.route.data['scope'] === 'process';
  readonly routeProcess = Number(this.route.paramMap.get('id')) || null;
  readonly routeStep = Number(this.route.queryParamMap.get('etapa')) || null;

  readonly focus = signal(new Date());
  readonly menu = signal<InterviewMenuState | null>(null);

  readonly canCreate = () => this.auth.can()('interviews', 'create');
  readonly canUpdate = () => this.auth.can()('interviews', 'update');

  constructor() {
    this.store.start(this.byProcess);
    inject(DestroyRef).onDestroy(inject(LayoutStore).holdMini());
  }

  openMenu(menu: AsamCalendarMenu): void {
    this.menu.set({
      event: menu.event as AsamCalendarEvent<InterviewData>,
      x: Math.min(menu.x, window.innerWidth - 230),
      y: Math.min(menu.y, window.innerHeight - 340),
    });
  }

  /** Arrastar um compromisso grava a nova data e marca como reagendado. */
  move(move: AsamCalendarMove): void {
    if (this.canUpdate()) void this.store.reschedule(move.event.id, stamp(move.start));
  }

  edit(id: string): void {
    if (!this.canUpdate()) return;
    this.aside.open(InterviewFormComponent, {
      inputs: { interviewId: id },
      outputs: { saved: () => this.store.changed('Entrevista atualizada.') },
      title: 'Editar entrevista',
      target: 'custom',
      size: EAsideCustomSize.w50,
      id: `interviews-${id}`,
    });
  }

  /** Novo agendamento a partir de um dia ou horário (clique ou cartão arrastado). */
  create(date: Date): void {
    if (!this.canCreate()) return;
    const day = ymd(date);
    this.aside.open(InterviewFormComponent, {
      inputs: { date: `${day} ${date.getHours() ? hourOf(date) : '08:00'}:00` },
      outputs: { saved: () => this.store.changed('Agendamento criado.') },
      title: 'Novo agendamento',
      target: 'custom',
      size: EAsideCustomSize.w50,
      id: `interviews-new-${day}`,
    });
  }

  /** "mais +N": todas as entrevistas do dia no painel lateral. */
  showDay(more: AsamCalendarMore): void {
    const day = ymd(more.date);
    this.aside.open(InterviewDayListComponent, {
      inputs: { events: more.events },
      outputs: { open: (event: AsamCalendarEvent) => this.edit(event.id) },
      title: `Entrevistas de ${day.split('-').reverse().join('/')}`,
      target: 'custom',
      size: EAsideCustomSize.w30,
      id: `interviews-day-${day}`,
    });
  }
}

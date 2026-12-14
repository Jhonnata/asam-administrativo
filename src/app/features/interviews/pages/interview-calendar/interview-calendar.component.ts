import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AsideService, EAsideCustomSize } from '@algures/components';
import {
  AsamCalendarComponent, AsamCalendarEvent, AsamCalendarMenu, AsamCalendarMore, AsamCalendarMove,
} from '@shared/components/asam-calendar/asam-calendar.component';
import { LayoutStore } from '@layout/states/layout.store';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { AuthStore } from '@core/services/auth.store';
import { InterviewCardComponent } from '../../components/interview-card/interview-card.component';
import { InterviewDayListComponent } from '../../components/interview-day-list/interview-day-list.component';
import { InterviewFiltersComponent } from '../../components/interview-filters/interview-filters.component';
import { InterviewFormComponent } from '../../components/interview-form/interview-form.component';
import { InterviewReturnComponent } from '../../components/interview-return/interview-return.component';
import { InterviewMenuComponent } from '../../components/interview-menu/interview-menu.component';
import { InterviewMenuAction, InterviewMenuState } from '../../models/interview-menu.models';
import { hourOf, stamp, ymd } from '../../models/interview.dates';
import { InterviewData } from '../../models/interview.models';
import { InterviewCalendarStore } from '../../states/interview-calendar.store';
import { PublicId } from '@core/utils/public-id';

/**
 * Agenda de entrevistas no calendário do ASAM (mês, semana, dia e ano). A tela junta os filtros, o calendário e o menu
 * do botão direito e abre o painel lateral; os dados ficam no `InterviewCalendarStore`. O menu do sistema fica recolhido
 * enquanto a agenda está aberta.
 */
@Component({
  selector: 'app-interview-calendar',
  standalone: true,
  imports: [RouterLink, AsamCalendarComponent, InterviewCardComponent, InterviewFiltersComponent, InterviewMenuComponent],
  providers: [InterviewCalendarStore],
  templateUrl: './interview-calendar.component.html',
  styleUrl: './interview-calendar.component.css',
})
export class InterviewCalendarComponent {
  private readonly route = inject(ActivatedRoute).snapshot;
  private readonly aside = inject(AsideService);
  private readonly auth = inject(AuthStore);
  private readonly confirm = inject(ConfirmService);

  readonly ui = ui;
  readonly store = inject(InterviewCalendarStore);
  /** Na agenda da triagem a lista é de um processo seletivo e pode ser filtrada por etapa. */
  readonly byProcess = this.route.data['scope'] === 'process';
  readonly routeProcess: PublicId | null = this.route.paramMap.get('id') || null;
  readonly routeStep = Number(this.route.queryParamMap.get('etapa')) || null;

  readonly focus = signal(new Date());
  readonly menu = signal<InterviewMenuState | null>(null);

  /** Na triagem o agendamento nasce na própria triagem (na inscrição), nunca na agenda. */
  readonly canCreate = () => !this.byProcess && this.auth.can()('interviews', 'create');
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

  /** Desativar pede confirmação; o resto vai direto. */
  async perform(action: InterviewMenuAction): Promise<void> {
    if (action.kind === 'deactivate' && !await this.confirm.ask({ title: 'Desativar entrevista', message: `Realmente deseja desativar a entrevista de ${action.title}? Ela sai da agenda.`, confirmLabel: 'Desativar', danger: true })) return;
    if (action.kind === 'return' && action.value === 'RN') {
      this.askNote(action);
      return;
    }
    await this.store.perform(action);
  }

  /** O retorno negativo leva uma observação, escrita no painel lateral antes de gravar. */
  private askNote(action: InterviewMenuAction & { kind: 'return' }): void {
    this.aside.open(InterviewReturnComponent, {
      inputs: { person: action.title, current: action.row.note ?? '' },
      outputs: { confirmed: (note: string) => void this.store.perform({ ...action, note }) },
      title: 'Retorno negativo',
      target: 'custom',
      size: EAsideCustomSize.w30,
      id: `interviews-return-${action.id}`,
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
      outputs: { saved: () => this.store.changed('Entrevista atualizada.'), removed: () => this.store.changed('Entrevista excluída.') },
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
    if (day < ymd(new Date())) {
      void this.confirm.notify('Data anterior a hoje', 'Você não pode criar uma agenda para um dia anterior a hoje.');
      return;
    }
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
      inputs: { events: () => this.store.events().filter(event => ymd(new Date(event.start)) === day) },
      outputs: { open: (event: AsamCalendarEvent) => this.edit(event.id), menu: (menu: AsamCalendarMenu) => this.openMenu(menu) },
      title: `Entrevistas de ${day.split('-').reverse().join('/')}`,
      target: 'custom',
      size: EAsideCustomSize.w30,
      id: `interviews-day-${day}`,
    });
  }
}

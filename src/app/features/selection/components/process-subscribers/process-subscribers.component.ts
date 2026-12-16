import { Component, computed, effect, inject, input, signal, TemplateRef, untracked, viewChild, ViewContainerRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AsideService, EAsideCustomSize, SelectBox } from '@algures/components';
import { defer } from 'rxjs';
import { gridComments, gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { GridTableComponent, NGridColumn } from '@shared/components/grid-table';
import { initials, shortDate } from '@core/utils/format';
import { CopyButtonComponent } from '@shared/components/copy-button/copy-button.component';
import { TemplateAside } from '@shared/services/template-aside';
import { tag, ui } from '@shared/ui/tw';
import { CrudRow } from '@shared/crud/models/crud.models';
import { GENDER_LABEL, SUBSCRIBER_SCOPES, subscriberColumns } from '../../configs/subscribers.configs';
import { GridRequest, OverviewStep } from '../../models/process-subscribers.models';
import { ProcessStep } from '../../models/subscriber-actions.models';
import { Subscriber, SubscriberPersonality } from '../../models/subscriber-profile.models';
import { whatsappUrl, mbtiType } from '../../selection.utils';
import { SubscriberActions } from '../../services/subscriber-actions.service';
import { ProcessSubscribersStore } from '../../states/process-subscribers.store';
import { ApplicantDetailsComponent } from '../applicant-details/applicant-details.component';
import { SubscriberInterviewsComponent } from '../subscriber-interviews/subscriber-interviews.component';
import { DiscReportComponent } from '../disc-report/disc-report.component';
import { PersonalityReportComponent } from '../personality-report/personality-report.component';
import { REPORT_TYPES } from '../../configs/personality-report.configs';
import { SubscriberProfileComponent } from '../subscriber-profile/subscriber-profile.component';
import { SubscriberTestsComponent } from '../subscriber-tests/subscriber-tests.component';

/**
 * "Gerenciar inscrições" do admin antigo, como aba do processo seletivo: inscritos por gênero e, por etapa, os que
 * aguardam seleção e os selecionados. Com seleção em lote (agendar entrevista, aprovar, enviar para a próxima etapa),
 * ações por inscrição, gênero e nascimento editáveis na própria linha, ficha do candidato e exportação.
 *
 * É uma aba aberta pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-process-subscribers',
  standalone: true,
  imports: [FormsModule, RouterLink, SelectBox, GridTableComponent, NGridColumn, ApplicantDetailsComponent, SubscriberInterviewsComponent, CopyButtonComponent],
  providers: [ProcessSubscribersStore],
  templateUrl: './process-subscribers.component.html',
})
export class ProcessSubscribersComponent {
  readonly ui = ui;
  readonly tag = tag;
  readonly initials = initials;
  readonly scopes = SUBSCRIBER_SCOPES;
  readonly preferencesUrl = gridPreferencesUrl('admin-selection-enrollments-v5');
  private readonly rowDetails = gridComments('admin-selection-enrollments');
  /**
   * A tabela busca as atividades de uma linha uma vez só. Depois de uma ação, um objeto novo faz ela
   * esquecer o que tinha e buscar de novo, já com o que foi feito.
   */
  readonly comments = computed(() => {
    this.store.revision();
    return { ...this.rowDetails, comments: { ...this.rowDetails.comments! } };
  });
  /** Selos ao lado do nome (agenda e testes). */
  readonly badge = 'inline-grid h-5 w-5 cursor-pointer place-items-center rounded-[3px] border-0 p-0 font-[inherit] text-[11px] text-white';
  /** Selo dos pontos do teste: uma linha só, na altura dos outros selos. */
  readonly scoreBadge = 'inline-flex h-5 cursor-pointer items-center gap-0.5 whitespace-nowrap rounded-[3px] border border-line bg-card px-1 py-0 font-[inherit] text-[9.5px] leading-none text-ink-2';
  /** Três linhas na coluna do candidato. O `!` vence o CSS da biblioteca. */
  readonly rowHeight = '[&_.ngt-root]:[--ngt-row-height:56px]!';
  readonly caption = 'm-0 mb-1 px-2 text-[10.5px] font-semibold uppercase tracking-[.045em] text-ink-3';

  readonly id = input.required<string | number>();
  readonly record = input.required<CrudRow>();

  private readonly store = inject(ProcessSubscribersStore);
  private readonly aside = inject(AsideService);
  private readonly actions = inject(SubscriberActions);

  readonly processId = computed(() => String(this.id()));
  private readonly grid = viewChild<GridTableComponent>('grid');
  readonly columns = computed(() => subscriberColumns(this.store.selectable(), this.store.view().kind === 'all'));
  private readonly panels = inject(TemplateAside);
  private readonly panelView = inject(ViewContainerRef);
  readonly person = this.store.person;
  /** Inscrito cujos outros processos estão abertos. */
  readonly processesOf = signal<Subscriber | null>(null);
  /** Selo da agenda aberto: as entrevistas abertas ou as finalizadas de um inscrito. */
  readonly interviewsOf = signal<{ row: Subscriber; kind: 'opened' | 'finished' } | null>(null);
  readonly interviewActivities = this.store.interviewActivities;
  /** Trocar de visão ou de filtro recria a tabela: volta à primeira página, sem a busca anterior. */
  readonly gridKey = computed(() => {
    const view = this.store.view();
    return [this.processId(), view.kind, view.kind === 'all' ? view.gender : view.step.step_id, this.store.scope(), this.store.selectable()].join('|');
  });
  readonly source = {
    load: (request: GridRequest) => defer(() => {
      this.store.setContext(this.processId(), this.record());
      return this.store.loadPage(request);
    }),
  };

  readonly overview = this.store.overview;
  readonly counts = this.store.counts;
  readonly view = this.store.view;
  readonly scope = this.store.scope;
  readonly rows = this.store.rows;
  readonly selected = this.store.selected;
  readonly error = this.store.error;
  readonly notice = this.store.notice;
  readonly exporting = this.store.exporting;
  readonly steps = this.store.steps;
  readonly open = this.store.open;
  readonly canDecide = this.store.canDecide;
  readonly stepView = this.store.stepView;
  readonly selectable = this.store.selectable;
  readonly allChecked = this.store.allChecked;
  readonly someChecked = this.store.someChecked;
  readonly genderViews = this.store.genderViews;
  readonly title = this.store.title;
  readonly subtitle = this.store.subtitle;
  readonly emptyText = this.store.emptyText;

  readonly situation = this.store.situation;
  readonly choose = this.store.choose;
  readonly setScope = this.store.setScope;
  readonly toggle = this.store.toggle;
  readonly toggleAll = this.store.toggleAll;
  readonly refresh = this.store.refresh;
  readonly export = this.store.export;

  constructor() {
    /** O registro recarregado (ex.: candidato inscrito pelo painel) atualiza os números e a lista. */
    let first = true;
    effect(() => {
      const record = this.record();
      const id = this.processId();
      untracked(() => {
        this.store.setContext(id, record);
        void this.store.loadOverview(id);
        if (!first) this.store.reload();
        first = false;
      });
    });
    effect(() => {
      if (this.store.revision()) untracked(() => this.grid()?.reload());
    });
  }

  date(value: unknown): string { return value ? shortDate(value) : '—'; }
  time(value: unknown): string { return typeof value === 'string' && value.length >= 16 ? value.slice(11, 16) : ''; }
  genderLabel(value: string | null): string { return value ? GENDER_LABEL[value] ?? value : '—'; }
  whatsapp(row: Subscriber): string | null { return whatsappUrl(row.applicant.cell_phone); }
  genderIcon(gender: string | null): string { return gender === 'F' ? 'pli-female' : gender === 'M' ? 'pli-male' : gender === 'O' ? 'pli-woman-man-sign' : 'pli-male-female'; }
  isAll(gender: string | null): boolean { const view = this.view(); return view.kind === 'all' && view.gender === gender; }
  isStep(kind: 'waiting' | 'approved', step: OverviewStep): boolean { const view = this.view(); return view.kind === kind && view.step.step_id === step.step_id; }
  isCurrent(step: OverviewStep): boolean { return this.open() && this.overview()?.current_step?.step_id === step.step_id; }
  nextOf(step: ProcessStep): OverviewStep | null { return this.steps().find(item => item.order > step.order) ?? null; }
  finishedPersonality(row: Subscriber) { return row.personality_tests.filter(test => test.status === 'completed'); }
  personalityTitle(test: SubscriberPersonality): string {
    const kind = mbtiType(test);
    return `${test.name}${kind ? ` · ${kind}` : ''}`;
  }

  /** Big Five e MBTI abrem o próprio relatório; o DISC, o painel com o resultado do teste. */
  openPersonality(row: Subscriber, test: SubscriberPersonality): void {
    if (!REPORT_TYPES.includes(test.type)) {
      this.aside.open(DiscReportComponent, {
        inputs: { candidate: row.applicant.social_name || row.applicant.name, test },
        title: 'Teste DISC', target: 'custom', size: EAsideCustomSize.w50, id: `personality-${row.number}-${test.uuid}`,
      });
      return;
    }
    this.aside.open(PersonalityReportComponent, {
      inputs: { processId: this.processId(), number: row.number, test: test.uuid },
      title: test.type === 'MBTI' ? 'Relatório MBTI' : 'Relatório Big Five', target: 'custom', size: EAsideCustomSize.w50, id: `personality-${row.number}-${test.uuid}`,
    });
  }
  openTests(row: Subscriber): void {
    this.aside.open(SubscriberTestsComponent, {
      inputs: { processId: this.processId(), subscriber: row },
      title: 'Testes de conhecimento', target: 'custom', size: EAsideCustomSize.w50, id: `tests-${row.number}`,
    });
  }
  navClass(active: boolean): string {
    return `flex w-full items-center justify-between gap-2 rounded-md border-0 px-2 py-1.5 text-left font-[inherit] text-[12px] cursor-pointer ${active ? 'bg-unip-light font-semibold text-unip' : 'bg-transparent text-ink-2 hover:bg-soft'}`;
  }

  disapproved(row: Subscriber): boolean { return row.steps.some(step => !!step.disapproved); }
  completed(row: Subscriber): boolean { return row.steps.length > 0 && row.steps.every(step => !!step.approved); }

  /** "Visualizar": o cadastro completo do candidato. */
  openPerson(row: Subscriber, panel: TemplateRef<unknown>): void {
    void this.store.viewPerson(row.applicant.id);
    this.panels.open(panel, this.panelView, row.applicant.social_name || row.applicant.name);
  }

  /** "Ver Processos": os outros processos seletivos do mesmo candidato. */
  openProcesses(row: Subscriber, panel: TemplateRef<unknown>): void {
    this.processesOf.set(row);
    this.panels.open(panel, this.panelView, 'Lista de processos');
  }

  openInterviews(row: Subscriber, kind: 'opened' | 'finished', panel: TemplateRef<unknown>): void {
    this.interviewsOf.set({ row, kind });
    void this.store.loadInterviewActivities(row.number);
    const title = kind === 'opened' ? 'Entrevistas Abertas' : 'Entrevistas Finalizadas';
    this.panels.open(panel, this.panelView, `${title} · ${row.applicant.social_name || row.applicant.name}`);
  }

  profile(row: Subscriber): void {
    this.aside.open(SubscriberProfileComponent, {
      inputs: { processId: this.processId(), subscriber: row, canDecide: this.canDecide() && this.open() },
      outputs: { changed: () => this.refresh() },
      title: `Inscrição ${row.number}`, target: 'custom', size: EAsideCustomSize.w50, id: `subscriber-${row.number}`,
    });
  }

  scheduleSelected(step: OverviewStep): void { this.actions.schedule(this.processId(), step, [...this.selected()], () => this.refresh()); }
  scheduleOne(step: OverviewStep, row: Subscriber): void { this.actions.schedule(this.processId(), step, [row.number], () => this.refresh()); }
  approveSelected(step: OverviewStep): Promise<void> { return this.store.run(() => this.actions.approve(this.processId(), step, [...this.selected()], this.nextOf(step), () => this.refresh())); }
  approveOne(step: OverviewStep, row: Subscriber): Promise<void> { return this.store.run(() => this.actions.approve(this.processId(), step, [row.number], this.nextOf(step), () => this.refresh())); }
  disapproveOne(step: OverviewStep, row: Subscriber): Promise<void> { return this.store.run(() => this.actions.disapprove(this.processId(), step, [row.number], () => this.refresh())); }
  nextSelected(next: OverviewStep): Promise<void> { return this.store.run(() => this.actions.next(this.processId(), next, [...this.selected()], () => this.refresh())); }
  nextOne(next: OverviewStep, row: Subscriber): Promise<void> { return this.store.run(() => this.actions.next(this.processId(), next, [row.number], () => this.refresh())); }
  previousOne(step: OverviewStep, row: Subscriber): Promise<void> {
    const options = this.steps().filter(item => item.order <= step.order);
    return this.store.run(() => this.actions.previous(this.processId(), options, step.step_id, row.number, () => this.refresh()));
  }
  apprentice(row: Subscriber): Promise<void> {
    return this.store.run(async () => (await this.actions.apprentice(this.processId(), row.number, row.applicant.name, () => this.refresh()))?.message ?? null);
  }
}

import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AlguresDatepickerComponent, AsideService, EAsideCustomSize, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage } from '../../core/api-error';
import { ConfirmService } from '../../shared/components/confirm-dialog/confirm.service';
import { ApiResource } from '../../shared/services/api-resource';
import { LayoutStore } from '../../shared/layouts/admin/states/layout.store';
import { AsamCalendarComponent, AsamCalendarDot, AsamCalendarEvent, AsamCalendarMenu, AsamCalendarMore, AsamCalendarMove, AsamCalendarRange } from '../../shared/components/asam-calendar/asam-calendar.component';
import { ui } from '../../shared/ui/tw';
import { AuthStore } from '../auth/states/auth.store';
import { CrudFormComponent } from './crud-form.component';
import { CrudOption, CrudRow } from './crud.models';
import { INTERVIEW_CREATE, INTERVIEW_SWATCHES, INTERVIEWS } from './selection.configs';

/** Etiquetas das entrevistas (as mesmas do formulário, em `selection.configs.ts`). */
const TAGS = INTERVIEW_SWATCHES.map(tag => ({ key: tag.id, label: tag.text, color: tag.color }));
const COLORS = Object.fromEntries(TAGS.map(tag => [tag.key, tag.color]));

const SITUATIONS = [{ id: 'open', text: 'Em aberto' }, { id: 'overdue', text: 'Atrasadas' }, { id: 'done', text: 'Concluídas' }];

const pad = (value: number): string => String(value).padStart(2, '0');
/** Data local no formato que a API pede ("2026-03-10"). */
const ymd = (date: Date): string => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
/** "2026-03-10 14:00:00" para gravar a nova data/hora. */
const stamp = (date: Date): string => `${ymd(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
/** "2026-03-10 14:00:00" → "2026-03-10T14:00:00", que o calendário entende sem trocar de fuso. */
const toIso = (value: unknown): string => String(value ?? '').replace(' ', 'T');


/** O que o calendário guarda em cada compromisso (`AsamCalendarEvent.data`). */
interface InterviewData { phone: string; row: CrudRow; color: string; cpf: string; time: string; createdBy: string; updatedBy: string }

/** Cartão de uma entrevista: nome, CPF, horário, quem criou e quem editou. Serve ao calendário e à lista do dia; sem `event`, é o modelo do "clique e arraste". */
@Component({
  selector: 'app-interview-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: block; }
    .iv-card { display: block; width: 100%; padding: 3px 6px 4px; background: var(--color-card); border-left: 4px solid var(--iv-color, #1fa0ee); border-radius: 6px; box-shadow: 0 1px 3px rgb(20 30 50 / .16); color: var(--color-ink-2); overflow: hidden; line-height: 1.2; }
    .iv-name { display: flex; align-items: center; gap: 3px; font-size: 9px; font-weight: 600; color: var(--color-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-transform: uppercase; }
    .iv-line { display: flex; align-items: center; gap: 3px; font-size: 8.5px; color: var(--color-ink-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .iv-line b { color: var(--color-ink-2); font-weight: 600; }
    .iv-by { display: inline-flex; align-items: center; gap: 3px; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .iv-by + .iv-by { margin-left: 6px; }
    .iv-sep { width: 1px; height: 8px; margin: 0 2px; background: var(--color-line); flex: none; }
    .iv-icon { flex: none; width: 8px; height: 8px; opacity: .75; }
  `,
  template: `
    @if (event(); as ev) {
      <span class="iv-card" [style.--iv-color]="ev.data?.color" [attr.data-testid]="'iv-' + ev.id">
        <span class="iv-name"><svg class="iv-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>{{ ev.title }}</span>
        <span class="iv-line">@if (ev.data?.cpf) {<svg class="iv-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h5M7 14h3"/></svg>{{ ev.data?.cpf }}<i class="iv-sep"></i>}<svg class="iv-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2"/></svg><b>{{ ev.data?.time }}</b></span>
        <span class="iv-line">@if (ev.data?.createdBy) {<span class="iv-by" title="Criado por"><svg class="iv-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6 19c1-3 4-4 6-4s5 1 6 4"/></svg>{{ ev.data?.createdBy }}</span>}@if (ev.data?.updatedBy) {<span class="iv-by" title="Editado por"><svg class="iv-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20l4-1L19 8l-3-3L5 16z"/></svg>{{ ev.data?.updatedBy }}</span>}</span>
      </span>
    } @else {
      <span class="iv-card" style="--iv-color:#a83fb9">
        <span class="iv-name">Nome pessoa</span>
        <span class="iv-line">000.000.000-00</span>
        <span class="iv-line"><b>--:--</b></span>
      </span>
    }
  `,
})
export class InterviewCardComponent {
  readonly event = input<AsamCalendarEvent<InterviewData> | null>(null);
}

/** Lista do "mais +N": todas as entrevistas de um dia, no painel lateral. */
@Component({
  selector: 'app-interview-day-list',
  standalone: true,
  imports: [InterviewCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-2 p-4" data-testid="day-list">
      <div class="text-[12px] text-ink-3">{{ events().length }} entrevista(s) neste dia.</div>
      @for (event of events(); track event.id) {
        <button type="button" class="cursor-pointer text-left" [attr.data-testid]="'list-' + event.id" (click)="open.emit(event)"><app-interview-card [event]="event" /></button>
      }
    </div>
  `,
})
export class InterviewDayListComponent {
  readonly events = input<AsamCalendarEvent<InterviewData>[]>([]);
  readonly open = output<AsamCalendarEvent<InterviewData>>();
}

/**
 * Agenda de entrevistas e agendamentos no calendário próprio do ASAM (mês, semana, dia e ano): cada compromisso já
 * mostra nome, CPF, horário, quem criou e quem editou; o painel ao lado filtra por criador, busca e etiqueta e traz
 * o cartão "clique e arraste" para marcar um novo agendamento. Os dias cheios têm "mais +N", que abre a lista do dia
 * no painel lateral. O menu fica recolhido enquanto a agenda está aberta.
 */
@Component({
  selector: 'app-interview-calendar',
  standalone: true,
  host: { '(document:click)': 'menu.set(null)', '(document:keydown.escape)': 'menu.set(null)', '(window:scroll)': 'menu.set(null)' },
  imports: [FormsModule, SelectBox, ToggleSwitchComponent, AlguresDatepickerComponent, InputComponent, AsamCalendarComponent, InterviewCardComponent],
  template: `
    <div class="grid grid-cols-[300px_minmax(0,1fr)] gap-3.5 max-lg:grid-cols-1" data-testid="interview-calendar">
      <aside [class]="ui.card + ' self-start'">
        <div class="space-y-5 p-3.5">
          <alg-datepicker [inline]="true" [show-input]="false" size="compact" [value]="focus()" (valueChange)="goTo($event)" data-testid="mini-calendar" />
          @if (byProcess) {
            <div><alg-select-box mode="floating-label" label="Processo seletivo" [data]="processes()" field-value="id" field-text="text" [filter]="true" dropdown-parent="body"
                                 [ngModel]="process()" (ngModelChange)="chooseProcess($event)" data-testid="filter-process" /></div>
            <div><alg-select-box mode="floating-label" label="Etapa" [data]="steps()" field-value="id" field-text="text" [allow-clear]="true" dropdown-parent="body"
                                 [ngModel]="step()" (ngModelChange)="chooseStep($event)" data-testid="filter-step" /></div>
          }
          <alg-toggle-switch label="Criado por mim" name="mine" [ngModel]="mine()" (ngModelChange)="filter('mine', $event)" data-testid="filter-mine" />
          <alg-input mode="floating-label" label="Pesquisar (nome, e-mail, CPF)" autocomplete="off" [ngModel]="search()" (ngModelChange)="typing($event)" name="search" data-testid="filter-search" />
          <div><alg-select-box mode="floating-label" label="Situação" [data]="situations" field-value="id" field-text="text" [allow-clear]="true" dropdown-parent="body"
                               [ngModel]="status()" (ngModelChange)="filter('status', $event)" data-testid="filter-status" /></div>
          <div>
            <div class="mb-2 text-[13px] font-semibold text-ink">Etiquetas</div>
            <div class="flex flex-wrap gap-1.5" role="group" aria-label="Etiquetas">
              @for (tag of tags; track tag.key) {
                <button type="button" class="h-5 w-8 cursor-pointer rounded-full border-2 border-transparent transition-transform hover:scale-110" [style.background]="tag.color"
                        [class.ring-2]="activeTags().includes(tag.key)" [class.ring-offset-2]="activeTags().includes(tag.key)" [class.ring-unip]="activeTags().includes(tag.key)"
                        [attr.aria-pressed]="activeTags().includes(tag.key)" [title]="tag.label" [attr.aria-label]="tag.label" (click)="toggleTag(tag.key)" [attr.data-testid]="'tag-' + tag.key"></button>
              }
            </div>
          </div>
          @if (canCreate()) {
            <div>
              <div class="mb-2 text-[11px] font-semibold uppercase tracking-[.045em] text-ink-3">Clique e arraste</div>
              <div class="cursor-grab" draggable="true" (dragstart)="dragNew($event)" data-testid="drag-new"><app-interview-card /></div>
              <div class="mt-1.5 text-[10.5px] text-ink-3">Arraste para um dia ou horário do calendário, ou clique num dia.</div>
            </div>
          }
        </div>
      </aside>

      <section [class]="ui.card + ' p-3.5'">
        @if (byProcess && !process()) {<div [class]="ui.notice" role="status" data-testid="choose-process">Escolha um processo seletivo (e, se quiser, uma etapa) para ver as entrevistas dele.</div>}
        @if (error()) {<div [class]="ui.warning" role="alert">{{ error() }}</div>}
        @if (notice()) {<div [class]="ui.notice" role="status">{{ notice() }}</div>}
        <asam-calendar [events]="events()" [loading]="loading()" [dots]="dots()" [(date)]="focus" (rangeChange)="changeRange($event)" (eventClick)="edit($event.id)" (dateClick)="create($event)"
                       (eventMove)="move($event)" (externalDrop)="create($event)" (more)="showDay($event)" (eventMenu)="openMenu($event)" data-testid="asam-calendar">
          <ng-template let-event><app-interview-card [event]="event" /></ng-template>
        </asam-calendar>
      </section>
    </div>
    @if (menu(); as open) {
      <div class="fixed z-[1000] min-w-[210px] rounded-[8px] border border-line bg-card py-1 shadow-lg" role="menu" [style.left.px]="open.x" [style.top.px]="open.y" data-testid="event-menu" (click)="$event.stopPropagation()" (contextmenu)="$event.preventDefault()">
        <div class="truncate px-3 py-1.5 text-[11px] font-semibold uppercase text-ink-3">{{ open.event.title }}</div>
        <div class="my-1 border-t border-line"></div>
        @if (canUpdate() && open.event.data?.row?.['enrollment_number']) {
          @let row = open.event.data!.row;
          <button type="button" role="menuitem" [class]="menuItem" [disabled]="row['attended']" data-testid="menu-attended" (click)="attend(open.event, false)">{{ row['attended'] ? 'Presença já marcada' : 'Marcar presença' }}</button>
          <button type="button" role="menuitem" [class]="menuItem" [disabled]="row['step_approved']" data-testid="menu-attended-next" (click)="attend(open.event, true)">Marcar presença (aprovar na etapa)</button>
          @if (row['attended'] && !row['step_approved']) {
            <button type="button" role="menuitem" [class]="menuItem" data-testid="menu-next-step" (click)="nextStep(open.event)">Enviar para a próxima etapa</button>
          }
          <button type="button" role="menuitem" [class]="menuItem + ' text-bad!'" data-testid="menu-deactivate" (click)="deactivate(open.event)">Desativar entrevista</button>
          <div class="my-1 border-t border-line"></div>
        }
        @if (canUpdate()) {
          <button type="button" role="menuitem" [class]="menuItem" data-testid="menu-positive" (click)="answer(open.event, 'RP')">Retorno positivo</button>
          <button type="button" role="menuitem" [class]="menuItem" data-testid="menu-negative" (click)="answer(open.event, 'RN')">Retorno negativo</button>
          <button type="button" role="menuitem" [class]="menuItem" data-testid="menu-email" (click)="sendEmail(open.event)">Enviar e-mail</button>
        }
        <button type="button" role="menuitem" [class]="menuItem" [disabled]="!open.event.data?.phone" data-testid="menu-whatsapp" (click)="whatsapp(open.event)">Abrir WhatsApp</button>
      </div>
    }
  `,
})
export class InterviewCalendarComponent {
  readonly ui = ui;
  readonly tags = TAGS;
  readonly situations = SITUATIONS;
  /** Na agenda da triagem (menu Triagem › Agenda) a lista é de um processo seletivo e pode ser filtrada por etapa. */
  readonly byProcess = inject(ActivatedRoute).snapshot.data['scope'] === 'process';
  readonly processes = signal<CrudOption[]>([]);
  readonly steps = signal<CrudOption[]>([]);
  readonly process = signal<number | null>(null);
  readonly step = signal<number | null>(null);
  readonly menu = signal<{ event: AsamCalendarEvent<InterviewData>; x: number; y: number } | null>(null);
  readonly menuItem = 'block w-full cursor-pointer px-3 py-1.5 text-left text-[12.5px] text-ink hover:bg-chip disabled:cursor-default disabled:text-ink-3 disabled:hover:bg-transparent';
  readonly focus = signal(new Date());
  readonly events = signal<AsamCalendarEvent<InterviewData>[]>([]);
  readonly status = signal<string | null>(null);
  readonly mine = signal(false);
  readonly search = signal('');
  readonly activeTags = signal<string[]>([]);
  readonly loading = signal(false);
  readonly dots = signal<Record<string, AsamCalendarDot[]> | null>(null);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private readonly auth = inject(AuthStore);
  private readonly confirm = inject(ConfirmService);
  private range: AsamCalendarRange | null = null;
  private requests = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;

  readonly canCreate = () => this.auth.can()('interviews', 'create');
  readonly canUpdate = () => this.auth.can()('interviews', 'update');

  constructor() {
    if (this.byProcess) void this.startProcess(inject(ActivatedRoute).snapshot);
    const release = inject(LayoutStore).holdMini();
    inject(DestroyRef).onDestroy(() => { release(); clearTimeout(this.timer); });
  }

  private async startProcess(route: { paramMap: { get(name: string): string | null }; queryParamMap: { get(name: string): string | null } }): Promise<void> {
    try {
      const rows = await this.api.get<CrudRow[]>('selection-processes', { all: 1 });
      this.processes.set(rows.map(row => ({ id: row['id'], text: String(row['name']) })));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
    const id = route.paramMap.get('id');
    if (id) await this.chooseProcess(Number(id), route.queryParamMap.get('etapa'));
  }

  /** Escolheu o processo: carrega as etapas dele e busca as entrevistas. */
  async chooseProcess(value: unknown, step: string | null = null): Promise<void> {
    const id = value ? Number(value) : null;
    this.process.set(id);
    this.step.set(step ? Number(step) : null);
    this.steps.set([]);
    if (id) {
      try {
        const info = await this.api.get<{ steps: { step_id: number; order: number; name: string }[] }>(`selection-processes/${id}/overview`);
        this.steps.set(info.steps.map(item => ({ id: item.step_id, text: `${item.order}. ${item.name}` })));
      } catch (error: unknown) {
        this.error.set(apiErrorMessage(error));
      }
    }
    this.events.set([]);
    void this.load();
  }

  chooseStep(value: unknown): void {
    this.step.set(value ? Number(value) : null);
    void this.load();
  }

  /** Leva o calendário até o dia escolhido no mini calendário. */
  goTo(date: Date | null): void {
    if (date) this.focus.set(date);
  }

  /** O calendário mudou de período (ou de visão): busca os compromissos dele. */
  changeRange(range: AsamCalendarRange): void {
    this.range = range;
    void this.load();
  }

  /** Troca um filtro e busca de novo os compromissos do período à vista. */
  filter(name: 'status' | 'mine', value: unknown): void {
    if (name === 'status') this.status.set(value ? String(value) : null);
    else this.mine.set(Boolean(value));
    void this.load();
  }

  /** A pesquisa espera o usuário parar de digitar. */
  typing(value: string): void {
    this.search.set(value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.load(), 600);
  }

  toggleTag(key: string): void {
    this.activeTags.update(list => list.includes(key) ? list.filter(item => item !== key) : [...list, key]);
    void this.load();
  }

  /** O cartão "clique e arraste" leva um texto qualquer, que o calendário entende como "novo agendamento". */
  dragNew(event: DragEvent): void {
    event.dataTransfer?.setData('text/plain', 'asam-new');
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copy';
  }

  private async load(): Promise<void> {
    const range = this.range;
    if (!range || (this.byProcess && !this.process())) return;
    const request = ++this.requests;
    this.error.set(null);
    this.loading.set(true);
    try {
      const params: Record<string, string | number | boolean> = { from: ymd(range.from), to: ymd(range.to), per_page: 500 };
      if (this.process()) params['selection_process_id'] = this.process()!;
      if (this.step()) params['step_id'] = this.step()!;
      if (this.status()) params['status'] = this.status()!;
      if (this.mine()) params['mine'] = true;
      if (this.search().trim()) params['q'] = this.search().trim();
      if (this.activeTags().length) params['tag'] = this.activeTags().join(',');
      if (range.view === 'year') {
        /* O ano inteiro não cabe numa página: a API devolve só os totais por dia e etiqueta, e cada etiqueta vira uma bolinha da sua cor. */
        delete params['per_page'];
        const totals = await this.api.get<{ date: string; tag: string; total: number }[]>('interviews/summary', params);
        if (request !== this.requests) return;
        const dots: Record<string, AsamCalendarDot[]> = {};
        for (const item of totals) (dots[item.date] ??= []).push({ color: COLORS[item.tag] ?? COLORS['default'], count: item.total });
        this.dots.set(dots);
        this.events.set([]);
        return;
      }
      const rows = await this.api.get<CrudRow[]>('interviews', params);
      if (request !== this.requests) return;
      this.dots.set(null);
      this.events.set(rows.map(row => {
        const when = String(row['attendance_date'] ?? '');
        return {
          id: String(row['id']),
          title: String(row['person']?.name ?? row['subject']),
          start: new Date(toIso(when)),
          color: COLORS[String(row['tag'])] ?? COLORS['default'],
          data: {
            row, phone: String(row['person']?.cell_phone ?? ''), color: COLORS[String(row['tag'])] ?? COLORS['default'], cpf: row['person']?.cpf ?? '', time: when.slice(11, 16) || '--:--',
            createdBy: row['created_by'] ?? '', updatedBy: row['updated_by'] ?? '',
          },
        };
      }));
    } catch (error: unknown) {
      if (request !== this.requests) return;
      this.events.set([]);
      this.error.set(apiErrorMessage(error));
    } finally {
      if (request === this.requests) this.loading.set(false);
    }
  }

  /** Botão direito no cartão: abre o menu de ações do admin antigo. */
  openMenu(menu: AsamCalendarMenu): void {
    this.menu.set({ event: menu.event as AsamCalendarEvent<InterviewData>, x: Math.min(menu.x, window.innerWidth - 230), y: Math.min(menu.y, window.innerHeight - 340) });
  }

  /** Retorno positivo ou negativo: marca o status e que o candidato compareceu, como no admin antigo. */
  async answer(event: AsamCalendarEvent<InterviewData>, status: 'RP' | 'RN'): Promise<void> {
    this.menu.set(null);
    try {
      await this.api.update('interviews', event.id, { info_status: status, attended: true });
      this.flash(status === 'RP' ? 'Retorno positivo registrado.' : 'Retorno negativo registrado.');
      await this.load();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  /**
   * Agenda da triagem: "Marcar presença" e "Marcar presença (próxima etapa)" do admin antigo. A segunda também aprova a
   * inscrição na etapa da entrevista e a coloca na seguinte.
   */
  async attend(event: AsamCalendarEvent<InterviewData>, approve: boolean): Promise<void> {
    this.menu.set(null);
    const row = event.data!.row;
    try {
      if (!row['attended']) await this.api.update('interviews', event.id, { attended: true });
      if (approve) await this.api.create(`interviews/${event.id}/next-step`, { step_id: row['step_id'] ?? null, next_step_id: row['next_step_id'] ?? null });
      this.flash(approve ? 'Presença marcada e inscrição aprovada na etapa.' : 'Presença marcada.');
      await this.load();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  async nextStep(event: AsamCalendarEvent<InterviewData>): Promise<void> {
    this.menu.set(null);
    const row = event.data!.row;
    try {
      await this.api.create(`interviews/${event.id}/next-step`, { step_id: row['step_id'] ?? null, next_step_id: row['next_step_id'] ?? null });
      this.flash('Inscrição aprovada na etapa e enviada para a próxima.');
      await this.load();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  async deactivate(event: AsamCalendarEvent<InterviewData>): Promise<void> {
    this.menu.set(null);
    if (!await this.confirm.ask({ title: 'Desativar entrevista', message: `Realmente deseja desativar a entrevista de ${event.title}? Ela sai da agenda.`, confirmLabel: 'Desativar', danger: true })) return;
    try {
      await this.api.update('interviews', event.id, { activated: false });
      this.flash('Entrevista desativada.');
      await this.load();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  async sendEmail(event: AsamCalendarEvent<InterviewData>): Promise<void> {
    this.menu.set(null);
    try {
      await this.api.create(`interviews/${event.id}/send-email`, {});
      this.flash('E-mail enviado.');
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  /** Abre o WhatsApp Web com a mensagem da entrevista (sem as marcas do HTML) para o telefone da pessoa. */
  whatsapp(event: AsamCalendarEvent<InterviewData>): void {
    this.menu.set(null);
    const phone = String(event.data?.phone ?? '').replace(/\D/g, '');
    const text = String(event.data?.row['description'] ?? '').replace(/<br\s*\/?>|<\/p>|<\/li>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
    window.open(`https://web.whatsapp.com/send?phone=${phone ? '55' + phone : ''}&text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }

  /** "mais +N": lista de todas as entrevistas do dia no painel lateral. */
  showDay(more: AsamCalendarMore): void {
    const day = ymd(more.date);
    this.aside.open(InterviewDayListComponent, {
      inputs: { events: more.events },
      outputs: { open: (event: AsamCalendarEvent) => void this.edit(event.id) },
      title: `Entrevistas de ${day.split('-').reverse().join('/')}`,
      target: 'custom',
      size: EAsideCustomSize.w30,
      id: `interviews-day-${day}`,
    });
  }

  async edit(id: string): Promise<void> {
    if (!this.auth.can()('interviews', 'update')) return;
    try {
      const row = await this.api.get<CrudRow>(`interviews/${id}`);
      this.aside.open(CrudFormComponent, {
        inputs: { config: INTERVIEWS, record: row, resource: INTERVIEWS.resource },
        outputs: { saved: () => { this.flash('Entrevista atualizada.'); void this.load(); } },
        title: 'Editar entrevista',
        target: 'custom',
        size: EAsideCustomSize.w50,
        id: `interviews-${id}`,
      });
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  /** Novo agendamento a partir de um dia ou horário (clique ou cartão arrastado): abre o formulário com a data escolhida. */
  create(date: Date): void {
    if (!this.canCreate()) return;
    const day = ymd(date);
    const hour = date.getHours() ? `${pad(date.getHours())}:${pad(date.getMinutes())}` : '08:00';
    this.aside.open(CrudFormComponent, {
      inputs: { config: INTERVIEW_CREATE, initial: { attendance_date: `${day} ${hour}:00` }, resource: INTERVIEW_CREATE.resource },
      outputs: { saved: () => { this.flash('Agendamento criado.'); void this.load(); } },
      title: 'Novo agendamento',
      target: 'custom',
      size: EAsideCustomSize.w50,
      id: `interviews-new-${day}`,
    });
  }

  /** Arrastar um compromisso grava a nova data e marca como reagendado, como no admin antigo. */
  async move(move: AsamCalendarMove): Promise<void> {
    if (!this.auth.can()('interviews', 'update')) return;
    try {
      await this.api.update('interviews', move.event.id, { attendance_date: stamp(move.start), rescheduled: true });
      this.flash('Entrevista reagendada.');
      await this.load();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  private flash(message: string): void {
    this.notice.set(message);
    setTimeout(() => this.notice.set(null), 4000);
  }
}

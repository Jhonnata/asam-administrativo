import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, contentChild, effect, input, model, output, signal, TemplateRef } from '@angular/core';

/** Compromisso mostrado no calendário. `data` leva o que o chamador quiser guardar (a linha da API, por exemplo). */
export interface AsamCalendarEvent<T = unknown> {
  id: string;
  title: string;
  start: Date;
  color?: string;
  data?: T;
}

/** Bolinha de um dia na visão de ano: cor e quantos compromissos ela representa. */
export interface AsamCalendarDot {
  color: string;
  count: number;
}

export type AsamCalendarView = 'month' | 'week' | 'day' | 'year';

/** Período à vista: `from` inclusive e `to` exclusive. */
export interface AsamCalendarRange {
  view: AsamCalendarView;
  from: Date;
  to: Date;
}

export interface AsamCalendarMove {
  event: AsamCalendarEvent;
  start: Date;
}

export interface AsamCalendarMenu {
  event: AsamCalendarEvent;
  x: number;
  y: number;
}

export interface AsamCalendarMore {
  date: Date;
  events: AsamCalendarEvent[];
}

/** Marca o texto arrastado quando o que se arrasta é um compromisso do próprio calendário. */
const EVENT_DRAG = 'asam-event:';

const START_HOUR = 7;
const END_HOUR = 20;
const HOUR_HEIGHT = 88;
const SLOT_MINUTES = 30;
const SLOT_HEIGHT = HOUR_HEIGHT * SLOT_MINUTES / 60;
const EVENT_MINUTES = 60;
/** Largura mínima de cada cartão lado a lado; passando disso, o dia ganha rolagem horizontal em vez de espremer os cartões. */
const LANE_MIN_WIDTH = 190;

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const WEEKDAYS_LONG = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const pad = (value: number): string => String(value).padStart(2, '0');
const keyOf = (date: Date): string => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const addDays = (date: Date, days: number): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const startOfDay = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);

interface MonthCell { date: Date; key: string; inMonth: boolean; today: boolean; events: AsamCalendarEvent[] }
interface Placed { event: AsamCalendarEvent; top: number; lane: number; lanes: number }
interface TimeColumn { date: Date; key: string; today: boolean; items: Placed[]; minWidth: number }
interface YearMonth { month: number; name: string; blanks: number[]; days: { date: Date; key: string; today: boolean; count: number; dots: AsamCalendarDot[] }[] }
interface DropMark { key: string; top: number }

function rangeOf(view: AsamCalendarView, date: Date): AsamCalendarRange {
  if (view === 'year') return { view, from: new Date(date.getFullYear(), 0, 1), to: new Date(date.getFullYear() + 1, 0, 1) };
  if (view === 'day') { const from = startOfDay(date); return { view, from, to: addDays(from, 1) }; }
  if (view === 'week') { const from = addDays(date, -date.getDay()); return { view, from, to: addDays(from, 7) }; }
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const rows = Math.ceil((first.getDay() + new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()) / 7);
  const from = addDays(first, -first.getDay());
  return { view, from, to: addDays(from, rows * 7) };
}

/** Lado a lado quando dois compromissos caem no mesmo horário (como na agenda do Google). */
function place(events: AsamCalendarEvent[]): Placed[] {
  const items = events
    .map(event => ({ event, start: clamp(event.start.getHours() * 60 + event.start.getMinutes(), START_HOUR * 60, (END_HOUR - 1) * 60) }))
    .sort((a, b) => a.start - b.start);
  const placed: (Placed & { cluster: number })[] = [];
  const clusterLanes: number[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;
  let cluster = -1;
  for (const item of items) {
    if (item.start >= clusterEnd) { cluster++; laneEnds = []; clusterLanes[cluster] = 0; }
    let lane = laneEnds.findIndex(end => end <= item.start);
    if (lane < 0) { lane = laneEnds.length; laneEnds.push(0); }
    laneEnds[lane] = item.start + EVENT_MINUTES;
    clusterLanes[cluster] = Math.max(clusterLanes[cluster], lane + 1);
    clusterEnd = Math.max(clusterEnd < 0 ? 0 : clusterEnd, item.start + EVENT_MINUTES);
    placed.push({ event: item.event, top: (item.start - START_HOUR * 60) / 60 * HOUR_HEIGHT, lane, lanes: 0, cluster });
  }
  return placed.map(({ cluster: index, ...rest }) => ({ ...rest, lanes: clusterLanes[index] }));
}

/**
 * Calendário próprio do ASAM, sem biblioteca: visões de mês (padrão), semana, dia e ano. Quem usa passa os compromissos
 * (`events`) do período avisado em `rangeChange`, escolhe o cartão de cada um num `<ng-template>` e recebe cliques,
 * "mais +N", arrastes de compromissos para outro dia/horário (`eventMove`) e cartões soltos de fora (`externalDrop`).
 */
@Component({
  selector: 'asam-calendar',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--asam-hour]': "hourHeight + 'px'" },
  templateUrl: './asam-calendar.component.html',
  styleUrl: './asam-calendar.component.css',
})
export class AsamCalendarComponent {
  /** Compromissos do período à vista. */
  readonly events = input<AsamCalendarEvent[]>([]);
  /** Dia em foco: define o mês, a semana, o dia ou o ano mostrados. */
  readonly date = model<Date>(new Date());
  readonly view = model<AsamCalendarView>('month');
  /** Quantos compromissos aparecem num dia do mês antes do "mais +N". */
  readonly maxPerDay = input(2);
  /** Mostra o carregamento sobre o calendário enquanto os compromissos do período chegam. */
  readonly loading = input(false);
  /**
   * Bolinhas por dia ("2026-12-07") da visão de ano, quando o chamador já tem os totais (a lista completa do ano pode ser grande
   * demais para trazer). Sem isto, as bolinhas saem dos próprios `events`, uma por cor.
   */
  readonly dots = input<Record<string, AsamCalendarDot[]> | null>(null);

  readonly rangeChange = output<AsamCalendarRange>();
  readonly eventClick = output<AsamCalendarEvent>();
  /** Clique num dia (mês) ou num horário vago (semana e dia); no mês a hora vem zerada. */
  readonly dateClick = output<Date>();
  readonly eventMove = output<AsamCalendarMove>();
  /** Algo de fora do calendário (o cartão "clique e arraste") foi solto num dia ou horário. */
  readonly externalDrop = output<Date>();
  /** O "mais +N" de um dia: o chamador mostra a lista completa onde preferir (painel lateral). */
  readonly more = output<AsamCalendarMore>();
  /** Botão direito num compromisso: posição na tela para o chamador abrir o menu dele. */
  readonly eventMenu = output<AsamCalendarMenu>();

  /** Cartão de cada compromisso: `<ng-template let-event let-view="view">…</ng-template>` dentro do `<asam-calendar>`. */
  readonly card = contentChild(TemplateRef);

  readonly views: { id: AsamCalendarView; label: string }[] = [
    { id: 'month', label: 'Mês' }, { id: 'week', label: 'Semana' }, { id: 'day', label: 'Dia' }, { id: 'year', label: 'Ano' },
  ];
  readonly weekdays = WEEKDAYS;
  readonly hourHeight = HOUR_HEIGHT;
  readonly slotHeight = SLOT_HEIGHT;
  readonly gridHeight = (END_HOUR - START_HOUR) * HOUR_HEIGHT;
  readonly hours = Array.from({ length: END_HOUR - START_HOUR }, (_, index) => pad(START_HOUR + index));
  readonly dropMark = signal<DropMark | null>(null);

  private readonly todayKey = keyOf(new Date());

  readonly range = computed(() => rangeOf(this.view(), this.date()), {
    equal: (a, b) => a.view === b.view && a.from.getTime() === b.from.getTime() && a.to.getTime() === b.to.getTime(),
  });

  readonly title = computed(() => {
    const date = this.date();
    const { from, to } = this.range();
    switch (this.view()) {
      case 'year': return String(date.getFullYear());
      case 'day': return `${WEEKDAYS_LONG[date.getDay()]}, ${date.getDate()} de ${MONTHS[date.getMonth()]} de ${date.getFullYear()}`;
      case 'week': {
        const last = addDays(to, -1);
        return from.getMonth() === last.getMonth()
          ? `${from.getDate()} – ${last.getDate()} de ${MONTHS[last.getMonth()]} de ${last.getFullYear()}`
          : `${from.getDate()} de ${MONTHS[from.getMonth()]} – ${last.getDate()} de ${MONTHS[last.getMonth()]} de ${last.getFullYear()}`;
      }
      default: return `${MONTHS[date.getMonth()]} de ${date.getFullYear()}`;
    }
  });

  private readonly byDay = computed(() => {
    const map = new Map<string, AsamCalendarEvent[]>();
    for (const event of this.events()) {
      const key = keyOf(event.start);
      map.set(key, [...(map.get(key) ?? []), event]);
    }
    for (const list of map.values()) list.sort((a, b) => a.start.getTime() - b.start.getTime());
    return map;
  });

  readonly weeks = computed<MonthCell[][]>(() => {
    const { from, to } = this.range();
    const month = this.date().getMonth();
    const byDay = this.byDay();
    const rows = Math.round((to.getTime() - from.getTime()) / 86_400_000 / 7);
    return Array.from({ length: rows }, (_, row) => Array.from({ length: 7 }, (_, col) => {
      const date = addDays(from, row * 7 + col);
      const key = keyOf(date);
      return { date, key, inMonth: date.getMonth() === month, today: key === this.todayKey, events: byDay.get(key) ?? [] };
    }));
  });

  readonly timeColumns = computed<TimeColumn[]>(() => {
    const { from, to } = this.range();
    const byDay = this.byDay();
    const total = Math.round((to.getTime() - from.getTime()) / 86_400_000);
    return Array.from({ length: total }, (_, index) => {
      const date = addDays(from, index);
      const key = keyOf(date);
      const items = place(byDay.get(key) ?? []);
      return { date, key, today: key === this.todayKey, items, minWidth: Math.max(...items.map(item => item.lanes), 1) > 2 ? Math.max(...items.map(item => item.lanes)) * LANE_MIN_WIDTH : 0 };
    });
  });

  /** Largura mínima da grade: cada cartão lado a lado precisa de espaço; o que passar disso rola na horizontal. */
  readonly gridMinWidth = computed(() => 56 + this.timeColumns().reduce((sum, column) => sum + column.minWidth, 0));

  readonly columnsTemplate = computed(() => `56px ${this.timeColumns().map(column => `minmax(${column.minWidth}px, 1fr)`).join(" ")}`);

  readonly yearMonths = computed<YearMonth[]>(() => {
    const year = this.date().getFullYear();
    const byDay = this.byDay();
    const given = this.dots();
    return Array.from({ length: 12 }, (_, month) => {
      const total = new Date(year, month + 1, 0).getDate();
      return {
        month,
        name: MONTHS[month],
        blanks: Array.from({ length: new Date(year, month, 1).getDay() }, (_, index) => index),
        days: Array.from({ length: total }, (_, index) => {
          const date = new Date(year, month, index + 1);
          const key = keyOf(date);
          const dots = given?.[key] ?? this.dotsOf(byDay.get(key) ?? []);
          return { date, key, today: key === this.todayKey, count: dots.reduce((sum, dot) => sum + dot.count, 0), dots };
        }),
      };
    });
  });

  private dotsOf(events: AsamCalendarEvent[]): AsamCalendarDot[] {
    const byColor = new Map<string, number>();
    for (const event of events) byColor.set(event.color ?? 'var(--color-unip)', (byColor.get(event.color ?? 'var(--color-unip)') ?? 0) + 1);
    return [...byColor].map(([color, count]) => ({ color, count }));
  }

  constructor() {
    effect(() => this.rangeChange.emit(this.range()));
  }

  step(direction: 1 | -1): void {
    const date = this.date();
    switch (this.view()) {
      case 'year': this.date.set(new Date(date.getFullYear() + direction, 0, 1)); break;
      case 'day': this.date.set(addDays(date, direction)); break;
      case 'week': this.date.set(addDays(date, 7 * direction)); break;
      default: this.date.set(new Date(date.getFullYear(), date.getMonth() + direction, 1));
    }
  }

  goToday(): void { this.date.set(new Date()); }

  openDay(date: Date, event: Event): void {
    event.stopPropagation();
    this.date.set(date);
    this.view.set('day');
  }

  openMonth(month: number): void {
    this.date.set(new Date(this.date().getFullYear(), month, 1));
    this.view.set('month');
  }

  pick(event: AsamCalendarEvent, domEvent: Event): void {
    domEvent.stopPropagation();
    this.eventClick.emit(event);
  }

  menu(event: AsamCalendarEvent, domEvent: MouseEvent): void {
    domEvent.preventDefault();
    domEvent.stopPropagation();
    this.eventMenu.emit({ event, x: domEvent.clientX, y: domEvent.clientY });
  }

  showMore(cell: MonthCell, domEvent: Event): void {
    domEvent.stopPropagation();
    this.more.emit({ date: cell.date, events: cell.events });
  }

  clickColumn(domEvent: MouseEvent, column: TimeColumn): void {
    this.dateClick.emit(this.slotOf(domEvent, column));
  }

  dragStart(domEvent: DragEvent, event: AsamCalendarEvent): void {
    domEvent.dataTransfer?.setData('text/plain', EVENT_DRAG + event.id);
    if (domEvent.dataTransfer) domEvent.dataTransfer.effectAllowed = 'move';
  }

  overDay(domEvent: DragEvent, cell: MonthCell): void {
    domEvent.preventDefault();
    if (this.dropMark()?.key !== cell.key) this.dropMark.set({ key: cell.key, top: 0 });
  }

  overColumn(domEvent: DragEvent, column: TimeColumn): void {
    domEvent.preventDefault();
    const top = this.slotOf(domEvent, column);
    const offset = ((top.getHours() * 60 + top.getMinutes()) - START_HOUR * 60) / SLOT_MINUTES * SLOT_HEIGHT;
    const mark = this.dropMark();
    if (mark?.key !== column.key || mark.top !== offset) this.dropMark.set({ key: column.key, top: offset });
  }

  leave(domEvent: DragEvent): void {
    const target = domEvent.relatedTarget as Node | null;
    if (!target || !(domEvent.currentTarget as HTMLElement).contains(target)) this.dropMark.set(null);
  }

  dropOnDay(domEvent: DragEvent, cell: MonthCell): void {
    domEvent.preventDefault();
    this.dropMark.set(null);
    const dragged = this.draggedEvent(domEvent);
    if (dragged) {
      const start = new Date(cell.date.getFullYear(), cell.date.getMonth(), cell.date.getDate(), dragged.start.getHours(), dragged.start.getMinutes());
      if (start.getTime() !== dragged.start.getTime()) this.eventMove.emit({ event: dragged, start });
    } else if (domEvent.dataTransfer?.getData('text/plain')) {
      this.externalDrop.emit(cell.date);
    }
  }

  dropOnColumn(domEvent: DragEvent, column: TimeColumn): void {
    domEvent.preventDefault();
    this.dropMark.set(null);
    const start = this.slotOf(domEvent, column);
    const dragged = this.draggedEvent(domEvent);
    if (dragged) {
      if (start.getTime() !== dragged.start.getTime()) this.eventMove.emit({ event: dragged, start });
    } else if (domEvent.dataTransfer?.getData('text/plain')) {
      this.externalDrop.emit(start);
    }
  }

  private draggedEvent(domEvent: DragEvent): AsamCalendarEvent | undefined {
    const data = domEvent.dataTransfer?.getData('text/plain') ?? '';
    return data.startsWith(EVENT_DRAG) ? this.events().find(event => event.id === data.slice(EVENT_DRAG.length)) : undefined;
  }

  /** Dia da coluna e horário (de 30 em 30 minutos) da posição do mouse. */
  private slotOf(domEvent: MouseEvent, column: TimeColumn): Date {
    const rect = (domEvent.currentTarget as HTMLElement).getBoundingClientRect();
    const slot = clamp(Math.floor((domEvent.clientY - rect.top) / SLOT_HEIGHT), 0, (END_HOUR - START_HOUR) * 60 / SLOT_MINUTES - 1);
    const minutes = START_HOUR * 60 + slot * SLOT_MINUTES;
    return new Date(column.date.getFullYear(), column.date.getMonth(), column.date.getDate(), Math.floor(minutes / 60), minutes % 60);
  }
}

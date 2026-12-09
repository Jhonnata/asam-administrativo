import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AlguresDatepickerComponent, AlguresTimepickerComponent, InputComponent, SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { apiUrl } from '../../../../core/api-url';
import { formatDay, parseDay } from '../../../../core/format';
import { tag, ui } from '../../../../shared/ui/tw';

interface AuditField { name: string; before: string | null; after: string | null; before_state: string | null; after_state: string | null; masked: boolean }
interface AuditEvent {
  id: number; action: string; module: string | null; table: string | null; record_id: string | null; origin: string | null; legacy: boolean;
  user: { id: number | null; name: string | null }; occurred_at_local: string; fields: AuditField[];
}
interface Page { data: AuditEvent[]; meta?: { total?: number; last_page?: number } }
/** Uma linha da tabela: um campo do evento (o legado listava por campo); a primeira linha do evento leva as células dele. */
interface Line { event: AuditEvent; field: AuditField | null; first: boolean; span: number }

type Filters = Record<'from_day' | 'from_time' | 'to_day' | 'to_time' | 'user' | 'module' | 'record' | 'action' | 'field' | 'origin' | 'q' | 'table', string>;

const ACTIONS: Record<string, { label: string; tone: 'g' | 'b' | 'r' | 'a' | 'n' }> = {
  CREATE: { label: 'Criação', tone: 'g' }, UPDATE: { label: 'Edição', tone: 'b' }, DELETE: { label: 'Exclusão', tone: 'r' }, RESTORE: { label: 'Restauração', tone: 'a' },
  ADD_STEP: { label: 'Inclusão na etapa', tone: 'n' }, APPROVE: { label: 'Aprovação', tone: 'g' }, APPROVE_STEP: { label: 'Aprovação na etapa', tone: 'g' },
  DISAPPROVE_STEP: { label: 'Reprovação na etapa', tone: 'r' }, PREVIOUS_STEP: { label: 'Volta de etapa', tone: 'a' }, CREATE_APPRENTICE: { label: 'Criação de aprendiz', tone: 'g' },
};
const ORIGINS: Record<string, string> = { screen: 'Tela', import: 'Importação', job: 'Rotina automática', api: 'API' };
const STATES: Record<string, string> = { missing: 'não informado', null: 'nulo', empty: 'vazio', unavailable: 'indisponível' };
const EMPTY: Filters = { from_day: '', from_time: '', to_day: '', to_time: '', user: '', module: '', record: '', action: '', field: '', origin: '', q: '', table: '' };
/** Filtros que vão para a URL e para a API com o mesmo nome. */
const PLAIN = ['user', 'module', 'record', 'action', 'field', 'origin', 'q', 'table'] as const;

/**
 * Auditoria do admin antigo: histórico somente leitura por campo (GET /audit), com os mesmos filtros (período em horário
 * de Brasília, usuário, módulo ou tabela, registro, ação, campo, origem e busca) e o filtro oculto de tabela vindo pela URL
 * (`/auditoria?table=apprentice&record=123`), para abrir o histórico de um registro a partir de outras telas.
 */
@Component({
  selector: 'app-audit-page',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, AlguresDatepickerComponent, AlguresTimepickerComponent],
  template: `
    <section [class]="ui.card" data-testid="audit-page">
      <div [class]="ui.cardHead">
        <div>
          <h2 class="m-0 text-[15px] font-bold text-ink">Histórico de alterações por campo <small class="text-[11.5px] font-normal text-ink-3">(somente leitura)</small></h2>
        </div>
      </div>

      <form class="grid grid-cols-12 gap-2 px-[18px] pt-3 max-md:grid-cols-2" (ngSubmit)="apply()" autocomplete="off" data-testid="audit-filters">
        <div class="col-span-3 grid grid-cols-[minmax(0,1fr)_96px] gap-2 max-md:col-span-2">
          <div class="min-w-0"><alg-datepicker input-mode="floating-label" label="De (horário de Brasília)" [value]="day(form.from_day)" (valueChange)="form.from_day = formatDay($event)" modal-parent="body" data-testid="audit-from" /></div>
          <alg-timepicker variant="clock" input-mode="floating-label" label="Hora" modal-parent="body" name="from_time" [(ngModel)]="form.from_time" data-testid="audit-from-time" />
        </div>
        <div class="col-span-3 grid grid-cols-[minmax(0,1fr)_96px] gap-2 max-md:col-span-2">
          <div class="min-w-0"><alg-datepicker input-mode="floating-label" label="Até (horário de Brasília)" [value]="day(form.to_day)" (valueChange)="form.to_day = formatDay($event)" modal-parent="body" data-testid="audit-to" /></div>
          <alg-timepicker variant="clock" input-mode="floating-label" label="Hora" modal-parent="body" name="to_time" [(ngModel)]="form.to_time" data-testid="audit-to-time" />
        </div>
        <alg-input class="col-span-3 max-md:col-span-1" mode="floating-label" label="Usuário (nome ou ID)" name="user" [(ngModel)]="form.user" data-testid="audit-user" />
        <alg-input class="col-span-3 max-md:col-span-1" mode="floating-label" label="Módulo ou tabela (ex.: apprentice)" name="module" [(ngModel)]="form.module" data-testid="audit-module" />
        <alg-input class="col-span-2 max-md:col-span-1" mode="floating-label" label="Registro (ID)" name="record" [(ngModel)]="form.record" data-testid="audit-record" />
        <alg-select-box class="col-span-2 max-md:col-span-1" mode="floating-label" label="Ação" placeholder="Todas" name="action" [data]="actions" field-value="id" field-text="text" [(ngModel)]="form.action" data-testid="audit-action" />
        <alg-input class="col-span-2 max-md:col-span-1" mode="floating-label" label="Campo (ex.: payroll)" name="field" [(ngModel)]="form.field" data-testid="audit-field" />
        <alg-select-box class="col-span-2 max-md:col-span-1" mode="floating-label" label="Origem" placeholder="Todas" name="origin" [data]="origins" field-value="id" field-text="text" [(ngModel)]="form.origin" data-testid="audit-origin" />
        <alg-input class="col-span-2 max-md:col-span-2" mode="floating-label" label="Busca (valor, usuário, campo…)" name="q" [(ngModel)]="form.q" data-testid="audit-q" />
        <div class="col-span-2 flex items-start gap-2 max-md:col-span-2">
          <button type="submit" [class]="ui.btnPrimary + ' h-[38px]'" data-testid="audit-apply">Filtrar</button>
          <button type="button" [class]="ui.btnOutline + ' h-[38px]'" (click)="clear()" data-testid="audit-clear">Limpar</button>
        </div>
      </form>

      @if (form.table) {
        <div class="flex items-center gap-2 px-[18px] pt-2 text-[12px] text-ink-2" data-testid="audit-table-filter">
          Tabela: <span [class]="tag('b')">{{ form.table }}</span>
          <button type="button" class="border-0 bg-transparent p-0 text-[11.5px] text-unip hover:underline" (click)="form.table = ''; apply()">remover</button>
        </div>
      }
      <p class="m-0 px-[18px] pt-2 text-[11.5px] text-ink-3">
        Valores de senha, token, credenciais, chaves, CPF e documentos aparecem como <strong>MASCARADO</strong>. Eventos marcados como <em>legado</em> vieram do log antigo e não têm valor anterior/posterior.
        A busca nos valores só vale com o período (De e Até) de até um ano.
      </p>

      @if (error()) {<div [class]="ui.formError + ' mx-[18px] mt-2'" role="alert" data-testid="audit-error">{{ error() }}</div>}

      <div class="mt-2 overflow-x-auto px-3 pb-2">
        <table class="w-full min-w-[1080px] table-fixed border-collapse text-[12px]" data-testid="audit-table">
          <thead>
            <tr class="whitespace-nowrap border-b border-line text-left text-[11px] font-semibold uppercase tracking-[.03em] text-ink-3">
              <th class="w-[150px] px-2 py-2">Data/hora</th>
              <th class="w-[150px] px-2 py-2">Usuário</th>
              <th class="w-[120px] px-2 py-2">Ação</th>
              <th class="w-[150px] px-2 py-2">Módulo / tabela</th>
              <th class="w-[90px] px-2 py-2">Registro</th>
              <th class="w-[140px] px-2 py-2">Campo</th>
              <th class="px-2 py-2">Valor anterior</th>
              <th class="px-2 py-2">Valor posterior</th>
              <th class="w-[100px] px-2 py-2">Origem</th>
            </tr>
          </thead>
          <tbody>
            @for (line of lines(); track line.event.id + '-' + (line.field?.name ?? '')) {
              <tr class="align-top hover:bg-soft" [class.border-t]="line.first" [class.border-line]="line.first" [attr.data-testid]="line.first ? 'audit-event-' + line.event.id : null">
                @if (line.first) {
                  <td class="whitespace-nowrap px-2 py-1.5 text-ink-2" [attr.rowspan]="line.span">{{ line.event.occurred_at_local }}</td>
                  <td class="truncate px-2 py-1.5" [attr.rowspan]="line.span" [title]="userOf(line.event)">{{ userOf(line.event) }}</td>
                  <td class="px-2 py-1.5" [attr.rowspan]="line.span"><span [class]="tag(actionOf(line.event.action).tone)">{{ actionOf(line.event.action).label }}</span></td>
                  <td class="px-2 py-1.5 leading-tight" [attr.rowspan]="line.span">
                    <span class="block truncate" [title]="line.event.module ?? ''">{{ line.event.module || '—' }}</span>
                    <small class="block truncate text-[10.5px] text-ink-3" [title]="line.event.table ?? ''">{{ line.event.table }}</small>
                  </td>
                  <td class="truncate px-2 py-1.5" [attr.rowspan]="line.span" [title]="line.event.record_id ?? ''">{{ line.event.record_id || '—' }}</td>
                }
                <td class="break-words px-2 py-1.5 text-ink-2">{{ fieldName(line.field) }}</td>
                @for (side of sides; track side) {
                  <td class="px-2 py-1.5">
                    @if (line.event.legacy) {
                      <span [class]="stateClass">legado</span>
                    } @else if (!line.field) {
                      <span [class]="stateClass">—</span>
                    } @else if (stateOf(line.field, side); as state) {
                      <span [class]="stateClass">{{ state }}</span>
                    } @else if (line.field?.masked && valueOf(line.field, side) === '[MASCARADO]') {
                      <span [class]="tag('n')">MASCARADO</span>
                    } @else {
                      <div class="max-h-40 overflow-auto whitespace-pre-wrap break-words">{{ valueOf(line.field, side) }}</div>
                    }
                  </td>
                }
                @if (line.first) {
                  <td class="px-2 py-1.5 text-ink-2" [attr.rowspan]="line.span">{{ originOf(line.event.origin) }}</td>
                }
              </tr>
            } @empty {
              <tr><td colspan="9" [class]="ui.empty">{{ loading() ? 'Carregando eventos…' : 'Nenhum evento encontrado para os filtros informados.' }}</td></tr>
            }
          </tbody>
        </table>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 border-t border-line px-[18px] py-2.5 text-[12px] text-ink-2">
        <span data-testid="audit-total">{{ total() }} evento(s)@if (loading()) { · carregando…}</span>
        <div class="flex items-center gap-2">
          <alg-select-box class="w-40 select-compact" [allow-clear]="false" [data]="perPageOptions" field-value="id" field-text="text" name="per-page" [ngModel]="perPage()" (ngModelChange)="setPerPage($event)" />
          <button type="button" [class]="ui.btnOutline" [disabled]="page() <= 1 || loading()" (click)="go(page() - 1)">Anterior</button>
          <span>Página {{ page() }} de {{ lastPage() }}</span>
          <button type="button" [class]="ui.btnOutline" [disabled]="page() >= lastPage() || loading()" (click)="go(page() + 1)" data-testid="audit-next-page">Próxima</button>
        </div>
      </div>
    </section>
  `,
})
export class AuditPageComponent implements OnInit {
  readonly ui = ui;
  readonly tag = tag;
  readonly formatDay = formatDay;
  readonly sides = ['before', 'after'] as const;
  readonly stateClass = 'text-[10.5px] italic text-ink-3';
  readonly actions = Object.entries(ACTIONS).map(([id, action]) => ({ id, text: action.label }));
  readonly origins = Object.entries(ORIGINS).map(([id, text]) => ({ id, text }));
  readonly perPageOptions = [20, 50, 100, 200].map(id => ({ id, text: `${id} por página` }));

  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  form: Filters = { ...EMPTY };
  readonly events = signal<AuditEvent[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly perPage = signal(50);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly lastPage = computed(() => Math.max(1, Math.ceil(this.total() / this.perPage())));
  readonly lines = computed<Line[]>(() => this.events().flatMap(event => {
    const fields = event.fields.length ? event.fields : [null];
    return fields.map((field, index) => ({ event, field, first: index === 0, span: fields.length }));
  }));

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    for (const key of PLAIN) {
      this.form[key] = params.get(key) ?? '';
    }
    [this.form.from_day, this.form.from_time] = this.split(params.get('from'));
    [this.form.to_day, this.form.to_time] = this.split(params.get('to'));
    void this.load();
  }

  day(value: string): Date | null {
    return parseDay(value);
  }

  apply(): void {
    this.page.set(1);
    void this.router.navigate([], { relativeTo: this.route, queryParams: this.params(), replaceUrl: true });
    void this.load();
  }

  clear(): void {
    this.form = { ...EMPTY };
    this.apply();
  }

  go(page: number): void {
    this.page.set(page);
    void this.load();
  }

  setPerPage(value: number): void {
    this.perPage.set(Number(value) || 50);
    this.go(1);
  }

  userOf(event: AuditEvent): string {
    return event.user?.name || (event.user?.id ? `#${event.user.id}` : '—');
  }

  actionOf(action: string): { label: string; tone: 'g' | 'b' | 'r' | 'a' | 'n' } {
    return ACTIONS[action] ?? { label: action, tone: 'n' };
  }

  originOf(origin: string | null): string {
    return origin ? (ORIGINS[origin] ?? origin) : '—';
  }

  fieldName(field: AuditField | null): string {
    if (!field) return '—';
    return field.name === '_record' ? '(registro inteiro)' : field.name === '_legacy' ? '(evento legado)' : field.name;
  }

  stateOf(field: AuditField | null, side: 'before' | 'after'): string | null {
    const state = side === 'before' ? field?.before_state : field?.after_state;
    return state ? (STATES[state] ?? null) : null;
  }

  valueOf(field: AuditField | null, side: 'before' | 'after'): string {
    return (side === 'before' ? field?.before : field?.after) ?? '';
  }

  /** Filtros preenchidos, no formato da API: período "AAAA-MM-DD HH:MM" (ou só o dia, que no "Até" vale o dia todo). */
  private params(): Record<string, string> {
    const params: Record<string, string> = {};
    for (const key of PLAIN) {
      const value = this.form[key].trim();
      if (value) params[key] = value;
    }
    const from = this.join(this.form.from_day, this.form.from_time);
    const to = this.join(this.form.to_day, this.form.to_time);
    if (from) params['from'] = from;
    if (to) params['to'] = to;
    return params;
  }

  private join(day: string, time: string): string {
    return day ? (time ? `${day} ${time}` : day) : '';
  }

  private split(value: string | null): [string, string] {
    const match = value ? /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?/.exec(value) : null;
    return match ? [match[1], match[2] ?? ''] : ['', ''];
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const body = await firstValueFrom(this.http.get<Page>(apiUrl('audit'), { params: { ...this.params(), page: this.page(), per_page: this.perPage() } }));
      this.events.set(body.data ?? []);
      this.total.set(Number(body.meta?.total ?? body.data?.length ?? 0));
    } catch (error: unknown) {
      this.events.set([]);
      this.total.set(0);
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}

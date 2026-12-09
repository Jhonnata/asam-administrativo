import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AlguresDatepickerComponent, AsideService, EAsideCustomSize, InputComponent, SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { apiUrl } from '../../../../core/api-url';
import { formatDay, initials, parseDay, shortDate } from '../../../../core/format';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { downloadXlsx, ExportCell, printPdf } from '../../../../shared/utils/table-export';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudRow } from '../../../crud/crud.models';
import { ProcessStep, SubscriberActions } from '../../services/subscriber-actions.service';
import { ENROLMENT_STATUS, GENDERS, Subscriber, SubscriberProfileComponent, whatsappUrl } from '../subscriber-profile/subscriber-profile.component';

interface OverviewStep extends ProcessStep { executed: boolean }
interface Overview { steps: OverviewStep[]; current_step: OverviewStep | null; subscribers: { total: number; male: number; female: number; lgbt: number } }
type View = { kind: 'all'; gender: string | null } | { kind: 'waiting' | 'approved'; step: OverviewStep };
interface Page { data: Subscriber[]; meta?: { total?: number; last_page?: number } }

const SCOPES = [{ id: 'all', text: 'Todos' }, { id: 'current', text: 'Na etapa atual' }, { id: 'previous', text: 'Na etapa anterior' }, { id: 'approved', text: 'Selecionados no processo' }];
const PER_PAGE = [{ id: 10, text: '10 por página' }, { id: 20, text: '20 por página' }, { id: 50, text: '50 por página' }];
const GENDER_LABEL: Record<string, string> = { F: 'Feminino', M: 'Masculino', O: 'LGBTQIA+' };

/**
 * "Gerenciar inscrições" do admin antigo, como aba do processo seletivo: inscritos por gênero e, por etapa, os que
 * aguardam seleção e os selecionados. Com seleção em lote (agendar entrevista, aprovar, enviar para a próxima etapa),
 * ações por inscrição, gênero e nascimento editáveis na própria linha, ficha do candidato e exportação.
 */
@Component({
  selector: 'app-process-subscribers',
  standalone: true,
  imports: [FormsModule, RouterLink, InputComponent, SelectBox, AlguresDatepickerComponent],
  template: `
    <div class="grid grid-cols-[230px_minmax(0,1fr)] gap-3.5 max-lg:grid-cols-1" data-testid="process-subscribers">
      <aside [class]="ui.card + ' self-start p-2.5'" aria-label="Listas de inscritos">
        <a [class]="ui.btnOutline + ' mb-2 w-full'" [routerLink]="['/processos-seletivos', processId(), 'agenda']">Agenda | Entrevistas</a>
        <p [class]="caption">Triagem</p>
        <nav class="grid gap-0.5">
          @for (item of genderViews(); track item.id) {
            <button type="button" [class]="navClass(isAll(item.id))" (click)="choose({ kind: 'all', gender: item.id })" [attr.data-testid]="'view-all-' + (item.id ?? 'todos')">
              <span class="truncate">{{ item.text }}</span><span [class]="tag(isAll(item.id) ? 'b' : 'n')">{{ item.count }}</span>
            </button>
          }
        </nav>
        <p [class]="caption + ' mt-3'">Etapas da triagem</p>
        @for (step of steps(); track step.step_id) {
          <div class="mb-1.5 border-b border-line pb-1.5 last:border-b-0" [attr.data-testid]="'view-step-' + step.order">
            <div class="flex items-center gap-1.5 px-2 py-1">
              <span class="min-w-0 flex-1 truncate text-[11px] font-bold uppercase" [class]="isCurrent(step) ? 'text-unip' : 'text-ink-3'" [title]="step.name">{{ step.order }}ª · {{ step.name }}</span>
              @if (isCurrent(step)) {<span [class]="tag('b')">Atual</span>}
              <a class="grid size-6 place-items-center rounded text-ink-3 hover:bg-soft hover:text-unip" title="Agenda da etapa" [routerLink]="['/processos-seletivos', processId(), 'agenda']" [queryParams]="{ etapa: step.step_id }">
                <svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>
              </a>
            </div>
            <button type="button" [class]="navClass(isStep('waiting', step))" (click)="choose({ kind: 'waiting', step })" data-testid="view-waiting">
              <span>Aguardando</span><span [class]="tag(isStep('waiting', step) ? 'b' : 'n')">{{ counts()[step.step_id]?.waiting ?? '…' }}</span>
            </button>
            <button type="button" [class]="navClass(isStep('approved', step))" (click)="choose({ kind: 'approved', step })" data-testid="view-approved">
              <span>Selecionados</span><span [class]="tag(isStep('approved', step) ? 'g' : 'n')">{{ counts()[step.step_id]?.approved ?? '…' }}</span>
            </button>
          </div>
        }
      </aside>

      <section [class]="ui.card">
        <div [class]="ui.cardHead">
          <div class="min-w-0">
            <p class="m-0 text-[11px] text-ink-3">Triagem: {{ record()['name'] }}</p>
            <h2 class="m-0 text-[15px] font-bold text-ink" data-testid="subscribers-title">{{ title() }}</h2>
            <p [class]="ui.cardSub">{{ subtitle() }}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" [class]="ui.btnOutline" [disabled]="exporting()" (click)="export('xlsx')" data-testid="subscribers-xlsx">{{ exporting() === 'xlsx' ? 'Gerando…' : 'Excel' }}</button>
            <button type="button" [class]="ui.btnOutline" [disabled]="exporting()" (click)="export('pdf')" data-testid="subscribers-pdf">{{ exporting() === 'pdf' ? 'Gerando…' : 'PDF' }}</button>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2 px-[18px] pt-2">
          <form class="w-72 max-md:w-full" (ngSubmit)="search()">
            <alg-input mode="floating-label" label="Pesquisar nome, e-mail, CPF ou inscrição" name="q" [(ngModel)]="term" autocomplete="off" data-testid="subscribers-search" />
          </form>
          @if (view().kind === 'all') {
            <alg-select-box class="w-56 select-compact" mode="floating-label" label="Quem ver" [allow-clear]="false" name="scope" [data]="scopes" field-value="id" field-text="text" [ngModel]="scope()" (ngModelChange)="setScope($event)" data-testid="subscribers-scope" />
          }
          @if (stepView(); as step) {
            @if (open() && canDecide()) {
              <div class="ml-auto flex flex-wrap items-center gap-2">
                <span class="text-[11.5px] text-ink-3">{{ selected().size }} escolhida(s)</span>
                @if (view().kind === 'waiting') {
                  <button type="button" [class]="ui.btnOutline" [disabled]="!selected().size" (click)="scheduleSelected(step)" data-testid="bulk-schedule">Agendar entrevista | Etapa {{ step.order }}</button>
                  <button type="button" [class]="ui.btnPrimary" [disabled]="!selected().size" (click)="approveSelected(step)" data-testid="bulk-approve">Selecionar candidatos | Etapa {{ step.order }}</button>
                } @else if (nextOf(step); as next) {
                  <button type="button" [class]="ui.btnPrimary" [disabled]="!selected().size" (click)="nextSelected(next)" data-testid="bulk-next">Enviar para a próxima etapa</button>
                }
              </div>
            }
          }
        </div>

        @if (error()) {<div [class]="ui.formError + ' mx-[18px] mt-2'" role="alert">{{ error() }}</div>}
        @if (notice()) {<div [class]="ui.notice + ' mx-[18px] mt-2 mb-0'" role="status" data-testid="subscribers-notice">{{ notice() }}</div>}

        <div class="mt-2 overflow-x-auto px-3 pb-2">
          <table class="w-full min-w-[820px] table-fixed border-collapse text-[12px]" data-testid="subscribers-table">
            <thead>
              <tr class="border-b border-line text-left text-[11px] font-semibold uppercase tracking-[.03em] text-ink-3">
                @if (selectable()) {
                  <th class="w-9 px-2 py-2"><input type="checkbox" class="size-3.5 accent-unip" [checked]="allChecked()" [indeterminate]="someChecked()" (change)="toggleAll()" aria-label="Escolher todas da página" data-testid="check-all" /></th>
                }
                <th class="px-2 py-2">Candidato</th>
                <th class="w-[124px] whitespace-nowrap px-2 py-2 text-center">Sexo / Nasc.</th>
                <th class="w-[138px] whitespace-nowrap px-2 py-2 text-center">Inscrição</th>
                <th class="w-32 px-2 py-2 text-center">Situação</th>
                <th class="w-[150px] px-2 py-2 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              @for (row of rows(); track row.number) {
                <tr class="border-b border-line/70 hover:bg-soft" [class.bg-unip-light]="selected().has(row.number)" [attr.data-testid]="'subscriber-' + row.number">
                  @if (selectable()) {
                    <td class="px-2 py-1.5"><input type="checkbox" class="size-3.5 accent-unip" [checked]="selected().has(row.number)" (change)="toggle(row.number)" [attr.aria-label]="'Escolher ' + row.applicant.name" data-testid="check-row" /></td>
                  }
                  <td class="px-2 py-1.5">
                    <div class="flex items-center gap-2.5">
                      <span [class]="ui.cellAvatar">{{ initials(row.applicant.social_name || row.applicant.name) }}</span>
                      <div class="flex min-w-0 flex-col items-start gap-0.5 leading-tight">
                        <button type="button" class="max-w-full truncate border-0 bg-transparent p-0 text-left text-[12px] font-semibold text-ink hover:text-unip hover:underline" [title]="row.applicant.name" (click)="profile(row)" data-testid="row-name">{{ row.applicant.social_name || row.applicant.name }}</button>
                        <small class="max-w-full truncate text-[11px] text-ink-3">{{ row.applicant.email || '@sem_email' }} · {{ row.applicant.cpf || '___.___.___-__' }}</small>
                        @if (row.interviews.opened.length || row.interviews.finished.length || row.knowledge_tests.length || finishedPersonality(row).length) {
                          <div class="flex flex-wrap gap-1">
                            @if (row.interviews.opened.length) {<span [class]="tag('b') + ' text-[10px]!'" title="Entrevistas abertas">{{ row.interviews.opened.length }} entrevista(s) aberta(s)</span>}
                            @if (row.interviews.finished.length) {<span [class]="tag('g') + ' text-[10px]!'" title="Entrevistas finalizadas">{{ row.interviews.finished.length }} finalizada(s)</span>}
                            @for (test of row.knowledge_tests; track test.subscriber_uuid) {<span [class]="tag('n') + ' text-[10px]!'" [title]="'Teste de conhecimento: ' + (test.name ?? '')">{{ (test.score ?? 0).toFixed(1) }} pts</span>}
                            @for (test of finishedPersonality(row); track test.uuid) {<span [class]="tag('a') + ' text-[10px]!'" [title]="test.name">{{ test.type }}</span>}
                          </div>
                        }
                      </div>
                    </div>
                  </td>
                  <td class="px-2 py-1.5 text-center">
                    <div class="flex flex-col items-center gap-0.5">
                    @if (editing()?.number === row.number && editing()?.field === 'gender') {
                      <alg-select-box class="select-compact" [allow-clear]="false" [data]="genders" field-value="id" field-text="text" name="gender-edit" [ngModel]="row.gender" (ngModelChange)="saveField(row, 'gender', $event)" data-testid="edit-gender" />
                    } @else {
                      <button type="button" [class]="editCell" [disabled]="!canEdit()" (click)="edit(row, 'gender')" title="Alterar o gênero da inscrição" data-testid="cell-gender">{{ genderLabel(row.gender) }}</button>
                    }
                    @if (editing()?.number === row.number && editing()?.field === 'birthdate') {
                      <alg-datepicker [value]="parseDay(row.birthdate)" (valueChange)="saveField(row, 'birthdate', formatDay($event))" [clearable]="false" placeholder="dd/mm/aaaa" modal-parent="body" data-testid="edit-birthdate" />
                    } @else {
                      <button type="button" [class]="editCell" [disabled]="!canEdit()" (click)="edit(row, 'birthdate')" title="Alterar o nascimento da inscrição" data-testid="cell-birthdate">{{ date(row.birthdate) }}</button>
                    }
                    </div>
                  </td>
                  <td class="px-2 py-1.5 text-center leading-tight"><strong class="text-[12px] text-ink">{{ row.number }}</strong><br /><small class="text-[10.5px] text-ink-3">{{ date(row.enrolled_at) }} {{ time(row.enrolled_at) }}</small></td>
                  <td class="px-2 py-1.5 text-center"><span [class]="tag(situation(row).tone) + ' max-w-full truncate'" [title]="situation(row).label">{{ situation(row).label }}</span></td>
                  <td class="px-2 py-1.5">
                    <div class="flex items-center justify-end gap-0.5">
                      <button type="button" [class]="ui.rowAction + (row.passage?.disapproved ? ' text-bad!' : '')" title="Ver informações" (click)="profile(row)" data-testid="row-info">
                        <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>
                      </button>
                      @if (view().kind === 'waiting' && open() && canDecide() && stepView(); as step) {
                        <button type="button" [class]="ui.rowAction" title="Agendar entrevista" (click)="scheduleOne(step, row)" data-testid="row-schedule">
                          <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>
                        </button>
                        <button type="button" [class]="ui.rowAction + ' hover:text-teal!'" title="Aprovar na etapa" (click)="approveOne(step, row)" data-testid="row-approve">
                          <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5L20 7"/></svg>
                        </button>
                        @if (!row.passage?.disapproved) {
                          <button type="button" [class]="ui.rowAction + ' hover:text-bad!'" title="Não selecionar" (click)="disapproveOne(step, row)" data-testid="row-disapprove">
                            <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 6l12 12M18 6L6 18"/></svg>
                          </button>
                        }
                      }
                      @if (view().kind === 'approved' && open() && canDecide() && stepView(); as step) {
                        @if (!row.apprentice_id) {
                          <button type="button" [class]="ui.rowAction" title="Voltar para a etapa (aguardando)" (click)="previousOne(step, row)" data-testid="row-previous">
                            <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg>
                          </button>
                        }
                        @if (nextOf(step); as next) {
                          @if (row.current_step === step.order) {
                            <button type="button" [class]="ui.rowAction" title="Enviar para a próxima etapa" (click)="nextOne(next, row)" data-testid="row-next">
                              <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>
                            </button>
                          }
                        }
                      }
                      @if (row.status === 'approved' || (view().kind === 'approved' && !nextOf(stepView()!))) {
                        @if (row.apprentice_id) {
                          <a [class]="ui.rowAction + ' text-teal!'" title="Ver aprendiz" [routerLink]="['/aprendizes', row.apprentice_id]" data-testid="row-apprentice-view">
                            <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0114 0M17 11l2 2 4-4"/></svg>
                          </a>
                        } @else if (row.status === 'approved' && canDecide()) {
                          <button type="button" [class]="ui.rowAction" title="Criar aprendiz" (click)="apprentice(row)" data-testid="row-apprentice">
                            <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0114 0M19 8v6M16 11h6"/></svg>
                          </button>
                        }
                      }
                      @if (whatsapp(row); as link) {
                        <a [class]="ui.rowAction + ' hover:text-teal!'" title="WhatsApp" [href]="link" target="_blank" rel="noopener" data-testid="row-whatsapp">
                          <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21l1.7-5A8.5 8.5 0 1112 20.5a8.4 8.4 0 01-4-1z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 01-1.8-1.8l.8-1-1-2z"/></svg>
                        </a>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td [attr.colspan]="selectable() ? 6 : 5" [class]="ui.empty">{{ loading() ? 'Carregando inscritos…' : emptyText() }}</td></tr>
              }
            </tbody>
          </table>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 border-t border-line px-[18px] py-2.5 text-[12px] text-ink-2">
          <span data-testid="subscribers-total">{{ total() }} inscrição(ões)@if (loading()) { · carregando…}</span>
          <div class="flex items-center gap-2">
            <alg-select-box class="w-40 select-compact" [allow-clear]="false" [data]="perPageOptions" field-value="id" field-text="text" name="per-page" [ngModel]="perPage()" (ngModelChange)="setPerPage($event)" />
            <button type="button" [class]="ui.btnOutline" [disabled]="page() <= 1 || loading()" (click)="go(page() - 1)">Anterior</button>
            <span>Página {{ page() }} de {{ lastPage() }}</span>
            <button type="button" [class]="ui.btnOutline" [disabled]="page() >= lastPage() || loading()" (click)="go(page() + 1)" data-testid="subscribers-next-page">Próxima</button>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class ProcessSubscribersComponent {
  readonly ui = ui;
  readonly tag = tag;
  readonly initials = initials;
  readonly parseDay = parseDay;
  readonly formatDay = formatDay;
  readonly genders = GENDERS;
  readonly scopes = SCOPES;
  readonly perPageOptions = PER_PAGE;
  readonly caption = 'm-0 mb-1 px-2 text-[10.5px] font-semibold uppercase tracking-[.045em] text-ink-3';
  readonly editCell = 'rounded px-1.5 py-0.5 border border-dashed border-transparent bg-transparent font-[inherit] text-[12px] text-ink-2 enabled:cursor-pointer enabled:hover:border-line enabled:hover:text-unip';

  readonly id = input.required<string | number>();
  readonly record = input.required<CrudRow>();

  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private readonly auth = inject(AuthStore);
  private readonly actions = inject(SubscriberActions);

  readonly processId = computed(() => Number(this.id()));
  readonly overview = signal<Overview | null>(null);
  readonly counts = signal<Record<number, { waiting: number; approved: number }>>({});
  readonly view = signal<View>({ kind: 'all', gender: null });
  readonly scope = signal('all');
  readonly page = signal(1);
  readonly perPage = signal(10);
  readonly query = signal('');
  term = '';
  readonly rows = signal<Subscriber[]>([]);
  readonly total = signal(0);
  readonly loading = signal(false);
  readonly selected = signal<Set<string>>(new Set());
  readonly editing = signal<{ number: string; field: 'gender' | 'birthdate' } | null>(null);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly exporting = signal<'xlsx' | 'pdf' | null>(null);

  readonly steps = computed(() => this.overview()?.steps ?? []);
  readonly open = computed(() => this.record()['current_status'] !== 'finished');
  readonly canEdit = computed(() => this.auth.can()('selection-processes', 'update'));
  readonly canDecide = computed(() => this.auth.can()('selection-processes', 'approve'));
  readonly stepView = computed(() => { const view = this.view(); return view.kind === 'all' ? null : view.step; });
  readonly selectable = computed(() => this.stepView() !== null && this.open() && this.canDecide());
  readonly lastPage = computed(() => Math.max(1, Math.ceil(this.total() / this.perPage())));
  readonly allChecked = computed(() => this.rows().length > 0 && this.rows().every(row => !row.number || this.selected().has(row.number)));
  readonly someChecked = computed(() => !this.allChecked() && this.rows().some(row => this.selected().has(row.number)));
  readonly genderViews = computed(() => {
    const counts = this.overview()?.subscribers;
    const items = [
      { id: null as string | null, text: 'Inscritos · Todos', count: counts?.total ?? 0 },
      { id: 'F', text: 'Inscritos · Feminino', count: counts?.female ?? 0 },
      { id: 'M', text: 'Inscritos · Masculino', count: counts?.male ?? 0 },
    ];
    if (Number(this.record()['lgbt_places'] ?? 0) > 0 || (counts?.lgbt ?? 0) > 0) items.push({ id: 'O', text: 'Inscritos · LGBTQIA+', count: counts?.lgbt ?? 0 });
    return items;
  });
  readonly title = computed(() => {
    const view = this.view();
    if (view.kind === 'all') return view.gender ? `Lista de inscritos · ${GENDER_LABEL[view.gender]}` : 'Lista de inscritos';
    return `${view.step.order}ª etapa · ${view.step.name}`;
  });
  readonly subtitle = computed(() => {
    const view = this.view();
    if (view.kind === 'waiting') return 'Candidatos aguardando seleção nesta etapa. Escolha as linhas para agendar ou aprovar em lote.';
    if (view.kind === 'approved') return 'Candidatos selecionados nesta etapa. Escolha as linhas para enviar à próxima etapa.';
    return 'Todos os inscritos no processo. Clique no nome para ver a ficha, as etapas, as entrevistas e os testes.';
  });
  readonly emptyText = computed(() => (this.view().kind === 'waiting' ? 'Ninguém aguardando seleção nesta etapa.' : this.view().kind === 'approved' ? 'Ninguém selecionado nesta etapa ainda.' : 'Nenhum inscrito encontrado.'));

  constructor() {
    /** O registro recarregado (ex.: candidato inscrito pelo painel) atualiza os números e a lista. */
    let first = true;
    effect(() => {
      this.record();
      const id = this.processId();
      untracked(() => {
        void this.loadOverview(id);
        if (!first) void this.load();
        first = false;
      });
    });
    effect(() => {
      this.view(); this.scope(); this.page(); this.perPage(); this.query();
      untracked(() => void this.load());
    });
  }

  date(value: unknown): string { return value ? shortDate(value) : '—'; }
  time(value: unknown): string { return typeof value === 'string' && value.length >= 16 ? value.slice(11, 16) : ''; }
  genderLabel(value: string | null): string { return value ? GENDER_LABEL[value] ?? value : '—'; }
  whatsapp(row: Subscriber): string | null { return whatsappUrl(row.applicant.cell_phone); }
  isAll(gender: string | null): boolean { const view = this.view(); return view.kind === 'all' && view.gender === gender; }
  isStep(kind: 'waiting' | 'approved', step: OverviewStep): boolean { const view = this.view(); return view.kind === kind && view.step.step_id === step.step_id; }
  isCurrent(step: OverviewStep): boolean { return this.open() && this.overview()?.current_step?.step_id === step.step_id; }
  nextOf(step: ProcessStep): OverviewStep | null { return this.steps().find(item => item.order > step.order) ?? null; }
  finishedPersonality(row: Subscriber) { return row.personality_tests.filter(test => test.status === 'completed'); }
  navClass(active: boolean): string {
    return `flex w-full items-center justify-between gap-2 rounded-md border-0 px-2 py-1.5 text-left font-[inherit] text-[12px] cursor-pointer ${active ? 'bg-unip-light font-semibold text-unip' : 'bg-transparent text-ink-2 hover:bg-soft'}`;
  }

  situation(row: Subscriber): { label: string; tone: string } {
    if (this.view().kind === 'waiting' && row.passage?.disapproved) return { label: 'Não selecionado', tone: 'r' };
    if (this.view().kind === 'all') {
      const disapproved = row.steps.some(step => step.disapproved && !step.approved);
      if (row.status === 'inProgress') return disapproved ? { label: 'Não selecionado', tone: 'r' } : { label: row.current_step_name ?? 'Em andamento', tone: 'b' };
    }
    return ENROLMENT_STATUS[row.status] ?? { label: row.status, tone: 'n' };
  }

  choose(view: View): void {
    this.view.set(view);
    this.rows.set([]);
    this.page.set(1);
    this.selected.set(new Set());
    this.editing.set(null);
    this.notice.set(null);
  }

  setScope(value: string | null): void { this.scope.set(value ?? 'all'); this.page.set(1); }
  setPerPage(value: number | null): void { this.perPage.set(Number(value) || 10); this.page.set(1); }
  search(): void { this.query.set(this.term.trim()); this.page.set(1); }
  go(page: number): void { this.page.set(page); }

  toggle(number: string): void {
    this.selected.update(current => { const next = new Set(current); if (next.has(number)) next.delete(number); else next.add(number); return next; });
  }

  toggleAll(): void {
    const all = this.allChecked();
    this.selected.update(current => {
      const next = new Set(current);
      for (const row of this.rows().filter(item => item.number)) { if (all) next.delete(row.number); else next.add(row.number); }
      return next;
    });
  }

  edit(row: Subscriber, field: 'gender' | 'birthdate'): void { this.editing.set({ number: row.number, field }); }

  async saveField(row: Subscriber, field: 'gender' | 'birthdate', value: unknown): Promise<void> {
    this.editing.set(null);
    if (!value || value === row[field]) return;
    await this.run(async () => {
      await this.api.update(`selection-processes/${this.processId()}/subscribers`, row.number, { [field]: value });
      void this.load();
      return `Inscrição ${row.number}: ${field === 'gender' ? 'gênero' : 'nascimento'} atualizado.`;
    });
  }

  profile(row: Subscriber): void {
    this.aside.open(SubscriberProfileComponent, {
      inputs: { processId: this.processId(), subscriber: row, canEdit: this.canEdit() && this.open(), canDecide: this.canDecide() && this.open() },
      outputs: { changed: () => this.refresh() },
      title: `Inscrição ${row.number}`, target: 'custom', size: EAsideCustomSize.w50, id: `subscriber-${row.number}`,
    });
  }

  scheduleSelected(step: OverviewStep): void { this.actions.schedule(this.processId(), step, [...this.selected()], () => this.refresh()); }
  scheduleOne(step: OverviewStep, row: Subscriber): void { this.actions.schedule(this.processId(), step, [row.number], () => this.refresh()); }
  approveSelected(step: OverviewStep): Promise<void> { return this.run(() => this.actions.approve(this.processId(), step, [...this.selected()], this.nextOf(step), () => this.refresh())); }
  approveOne(step: OverviewStep, row: Subscriber): Promise<void> { return this.run(() => this.actions.approve(this.processId(), step, [row.number], this.nextOf(step), () => this.refresh())); }
  disapproveOne(step: OverviewStep, row: Subscriber): Promise<void> { return this.run(() => this.actions.disapprove(this.processId(), step, [row.number], () => this.refresh())); }
  nextSelected(next: OverviewStep): Promise<void> { return this.run(() => this.actions.next(this.processId(), next, [...this.selected()], () => this.refresh())); }
  nextOne(next: OverviewStep, row: Subscriber): Promise<void> { return this.run(() => this.actions.next(this.processId(), next, [row.number], () => this.refresh())); }
  previousOne(step: OverviewStep, row: Subscriber): Promise<void> { return this.run(() => this.actions.previous(this.processId(), step, row.number, () => this.refresh())); }
  apprentice(row: Subscriber): Promise<void> {
    return this.run(async () => (await this.actions.apprentice(this.processId(), row.number, row.applicant.name, () => this.refresh()))?.message ?? null);
  }

  /** Lista e contadores de novo, depois de uma ação. */
  refresh(): void {
    this.selected.set(new Set());
    void this.load();
    void this.loadCounts();
  }

  async export(format: 'xlsx' | 'pdf'): Promise<void> {
    this.exporting.set(format);
    this.error.set(null);
    try {
      const rows: Subscriber[] = [];
      for (let page = 1; page <= 100; page++) {
        const body = await this.fetch(page, 200);
        rows.push(...body.data);
        if (page >= (body.meta?.last_page ?? 1) || !body.data.length) break;
      }
      const table = {
        name: `inscritos-${this.view().kind === 'all' ? 'processo' : 'etapa'}-${this.processId()}`,
        title: `${this.record()['name']} · ${this.title()}`,
        headers: ['Candidato', 'E-mail', 'CPF', 'Celular', 'Sexo', 'Nascimento', 'Nº inscrição', 'Inscrito em', 'Etapa atual', 'Situação'],
        rows: rows.map((row): ExportCell[] => [
          row.applicant.social_name || row.applicant.name, row.applicant.email, row.applicant.cpf, row.applicant.cell_phone, this.genderLabel(row.gender),
          row.birthdate ? shortDate(row.birthdate) : '', row.number, row.enrolled_at ? shortDate(row.enrolled_at, true) : '', row.current_step_name, this.situation(row).label,
        ]),
      };
      if (format === 'xlsx') downloadXlsx(table); else printPdf(table);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.exporting.set(null);
    }
  }

  private params(): Record<string, string | number> {
    const view = this.view();
    const params: Record<string, string | number> = {};
    if (view.kind === 'all') {
      if (view.gender) params['gender'] = view.gender;
      if (this.scope() !== 'all') params['scope'] = this.scope();
    } else {
      params['step_id'] = view.step.step_id;
      params['step_result'] = view.kind === 'waiting' ? 'waiting' : 'approved';
    }
    if (this.query()) params['q'] = this.query();
    return params;
  }

  private fetch(page: number, perPage: number, params = this.params()): Promise<Page> {
    return firstValueFrom(this.http.get<Page>(apiUrl(`selection-processes/${this.processId()}/subscribers`), { params: { ...params, page, per_page: perPage } }));
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const body = await this.fetch(this.page(), this.perPage());
      this.rows.set(body.data ?? []);
      this.total.set(Number(body.meta?.total ?? body.data?.length ?? 0));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
      this.rows.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  private async loadOverview(id: number): Promise<void> {
    try {
      this.overview.set(await this.api.get<Overview>(`selection-processes/${id}/overview`));
      await this.loadCounts();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  /** Quantos aguardam e quantos foram selecionados em cada etapa (os números do menu do admin antigo). */
  private async loadCounts(): Promise<void> {
    const entries = await Promise.all(this.steps().map(async step => {
      const [waiting, approved] = await Promise.all((['waiting', 'approved'] as const).map(result =>
        this.fetch(1, 1, { step_id: step.step_id, step_result: result }).then(body => Number(body.meta?.total ?? 0)).catch(() => 0)));
      return [step.step_id, { waiting, approved }] as const;
    }));
    this.counts.set(Object.fromEntries(entries));
  }

  private async run(action: () => Promise<string | null>): Promise<void> {
    this.error.set(null);
    this.notice.set(null);
    try {
      const message = await action();
      if (message !== null) this.notice.set(message);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }
}

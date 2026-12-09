import { InputComponent, SelectBox } from '@algures/components';
import { SafeHtmlPipe } from '../../../../shared/pipes/safe-html.pipe';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { shortDate } from '../../../../core/format';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudRow } from '../../../crud/crud.models';

interface LinkedTest { id: number; uuid: string; name: string }
interface Step { step_id: number; order: number | null; name: string; description: string | null; executed: boolean; executed_at: string | null; knowledge_tests?: LinkedTest[]; personality_tests?: LinkedTest[] }
type TestKind = 'knowledge' | 'personality';
interface TestOption { id: number; text: string }
interface Counts { total: number; male: number; female: number; lgbt: number }
interface Overview {
  steps: Step[];
  current_step: Step | null;
  next_step: Step | null;
  subscribers: Counts & { in_current_step: number };
  available: Counts;
  has_enrollments: boolean;
  process?: Record<string, unknown>;
}

const STATUS: Record<string, { label: string; tone: string; hint: string }> = {
  opened: { label: 'Aberto', tone: 'b', hint: 'Recebendo inscrições' },
  inProgress: { label: 'Em andamento', tone: 'g', hint: 'Etapas em execução' },
  finished: { label: 'Finalizado', tone: 'n', hint: 'Processo encerrado' },
};

const DAY = 86_400_000;

/**
 * Visão geral do processo seletivo (como a "Triagem - Overview" do admin antigo): situação, período das inscrições
 * com andamento, etapa atual e próxima, vagas por gênero e as etapas do processo de admissão.
 */
@Component({
  selector: 'app-process-overview',
  standalone: true,
  imports: [FormsModule, RouterLink, SafeHtmlPipe, InputComponent, SelectBox],
  template: `
    @if (error()) {<div [class]="ui.warning" role="alert">{{ error() }}</div>}
    @if (notice()) {<div [class]="ui.notice" role="status">{{ notice() }}</div>}
    @if (data(); as info) {
      <section [class]="ui.card + ' mb-3.5'" data-testid="process-overview">
        <div [class]="ui.cardHead">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-[18px] font-bold text-ink" data-testid="detail-title">{{ record()['name'] }}</h2>
              <span [class]="tag(status().tone)" data-testid="process-status">{{ status().label }}</span>
            </div>
            @if (record()['description']) {<div [class]="ui.cardSub" [innerHTML]="record()['description'] | safeHtml"></div>}
          </div>
          <div class="flex flex-wrap items-center gap-2">
            @if (can('update')) {<button type="button" [class]="ui.btnOutline" (click)="toggleAdd()" data-testid="add-applicant">Adicionar candidato</button>}
            @if (can('view', 'interviews')) {<a [class]="ui.btnOutline" routerLink="/entrevistas">Acessar agenda</a>}
            <a [class]="ui.btnOutline" href="#process-tabs">Gerenciar candidatos</a>
            @if (can('approve') && record()['current_status'] !== 'finished') {
              @if (!info.current_step?.executed) {
                <button type="button" [class]="ui.btnPrimary" (click)="finishStep(info)" data-testid="finish-step">Finalizar etapa atual</button>
              } @else {
                <button type="button" [class]="ui.btnPrimary" (click)="finishProcess()" data-testid="finish-process">Finalizar processo</button>
              }
            }
          </div>
        </div>

        @if (record()['private'] && record()['private_url']) {
          <div class="mx-[18px] mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-warn/30 bg-warn-bg px-3.5 py-2.5 text-[12px]" data-testid="overview-private-link">
            <span [class]="tag('a')">Processo privado</span>
            <span class="text-ink-2">Inscrições só pelo link:</span>
            <a class="min-w-0 break-all font-semibold text-unip hover:underline" [href]="record()['private_url']" target="_blank" rel="noopener">{{ record()['private_url'] }}</a>
            <button type="button" [class]="ui.btnOutline" (click)="copy(record()['private_url'])">{{ copied() ? 'Copiado!' : 'Copiar link' }}</button>
          </div>
        }
        @if (adding()) {
          <form class="mx-[18px] mt-2 flex flex-wrap items-end gap-3 rounded-lg border border-line bg-soft p-3" (ngSubmit)="addApplicant()" data-testid="add-applicant-form">
            <div class="w-64"><alg-input mode="floating-label" label="CPF do candidato" name="cpf" [(ngModel)]="cpf" autocomplete="off" data-testid="applicant-cpf" /></div>
            <label class="flex items-center gap-2 pb-2 text-[12px] text-ink-2"><input type="checkbox" name="skip" [(ngModel)]="skipRules" /> Ignorar período e ano de nascimento</label>
            <button type="submit" [class]="ui.btnPrimary" [disabled]="saving() || !cpf.trim()">Inscrever</button>
            <button type="button" [class]="ui.btnOutline" (click)="toggleAdd()">Cancelar</button>
          </form>
        }
        @if (info.subscribers.in_current_step === 0 && record()['current_status'] !== 'finished' && !info.current_step?.executed) {
          <div class="mx-[18px] mt-3 text-[11px] font-medium text-bad" data-testid="step-hint">* Aprove ao menos um candidato na etapa atual para poder finalizá-la.</div>
        }

        <div class="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3 px-[18px] pt-3.5">
          <div class="rounded-lg border border-line p-3.5">
            <div [class]="label">Situação</div>
            <div class="mt-1 text-[15px] font-bold text-ink">{{ status().label }}</div>
            <div class="text-[11px] text-ink-3">{{ status().hint }}</div>
          </div>
          <div class="rounded-lg border border-line p-3.5" data-testid="availability">
            <div [class]="label">Disponibilidade</div>
            <div class="mt-1 text-[12.5px] text-ink"><strong>{{ day(record()['started_at']) }}</strong> à <strong>{{ day(record()['ended_at']) }}</strong></div>
            <div class="mt-2 h-2 overflow-hidden rounded-full bg-chip" role="progressbar" [attr.aria-valuenow]="period()"><div class="h-full rounded-full bg-unip" [style.width.%]="period()"></div></div>
            <div class="mt-1 text-[11px] text-ink-3">{{ period() }}% do período de inscrições</div>
          </div>
          <div class="rounded-lg border border-line p-3.5" data-testid="current-step">
            <div [class]="label">Etapa atual</div>
            @if (info.current_step; as step) {
              <div class="mt-1 flex items-center gap-1.5 text-[13px] font-semibold text-ink"><span [class]="step.executed ? 'text-ok' : 'text-warn'">{{ step.executed ? '✔' : '●' }}</span>{{ step.order }}ª | {{ step.name }}</div>
              <div class="text-[11px] text-ink-3">{{ step.executed ? 'Etapa finalizada' : 'Disponível para aprovação' }}</div>
            } @else {<div class="mt-1 text-[12px] text-ink-3">Nenhuma etapa em execução.</div>}
          </div>
          <div class="rounded-lg border border-line p-3.5" data-testid="next-step">
            <div [class]="label">Próxima etapa</div>
            @if (info.next_step; as step) {
              <div class="mt-1 text-[13px] font-semibold text-ink">{{ step.order }}ª | {{ step.name }}</div>
              <div class="text-[11px] text-ink-3">Próxima etapa disponível</div>
            } @else {<div class="mt-1 text-[12px] text-ink-3">Não há próxima etapa.</div>}
          </div>
        </div>

        <div class="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-4 px-[18px] pt-4 pb-[18px] max-lg:grid-cols-1">
          <div class="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3" data-testid="kpis">
            @for (kpi of kpis(); track kpi.key) {
              <div class="rounded-lg border border-line p-3.5 text-center" [attr.data-testid]="'kpi-' + kpi.key">
                <svg viewBox="0 0 80 80" class="mx-auto size-[76px]" aria-hidden="true">
                  <circle cx="40" cy="40" r="32" fill="none" stroke="var(--color-chip)" stroke-width="8" />
                  <circle cx="40" cy="40" r="32" fill="none" [attr.stroke]="kpi.color" stroke-width="8" stroke-linecap="round" stroke-dasharray="201" [attr.stroke-dashoffset]="201 - 201 * kpi.percent / 100" transform="rotate(-90 40 40)" />
                  <text x="40" y="45" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor" class="text-ink">{{ kpi.percent }}%</text>
                </svg>
                <div class="mt-2 text-[11.5px] font-semibold text-ink-2">{{ kpi.label }}</div>
                <div class="text-[28px] font-bold leading-tight" [style.color]="kpi.color">{{ kpi.value }}</div>
                <div class="text-[11px]" [class]="kpi.available < 0 ? 'text-bad' : 'text-ink-3'">{{ kpi.hint }}</div>
              </div>
            }
          </div>
          <div class="min-w-0 rounded-lg border border-line p-3.5" data-testid="admission-process">
            <div [class]="label">Processo de admissão</div>
            <div class="mt-1 text-[14px] font-bold text-ink">{{ info.process?.['admission_process_name'] ?? record()['admission_process_name'] ?? 'Processo de admissão #' + record()['admission_process_id'] }}</div>
            <div class="mt-2 text-[11px] font-semibold text-ink-2">Etapas</div>
            <ul class="mt-1 divide-y divide-line">
              @for (step of info.steps; track step.step_id + ':' + step.order) {
                <li>
                  <button type="button" class="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-[12.5px] text-ink hover:bg-soft"
                          [class.bg-soft]="isRunning(step, info)" (click)="open.set(open() === step.step_id ? null : step.step_id)" [attr.data-testid]="'step-' + step.order">
                    <span [class]="step.executed ? 'text-ok' : isRunning(step, info) ? 'text-unip' : 'text-ink-3'">{{ step.executed ? '✔' : isRunning(step, info) ? '●' : '○' }}</span>
                    <span class="min-w-0 flex-1 truncate">{{ step.order }}ª | {{ step.name }}</span>
                    @if (isRunning(step, info)) {<span [class]="tag('b')">Em execução</span>}
                    @else if (step.executed && step.executed_at) {<span class="text-[10.5px] text-ink-3">{{ day(step.executed_at) }}</span>}
                  </button>
                  @if (open() === step.step_id) {<div class="px-8 pb-2 text-[11.5px] text-ink-2" [innerHTML]="(step.description || 'Sem descrição.') | safeHtml"></div>}
                  <div class="flex flex-wrap items-center gap-1.5 px-8 pb-2" [attr.data-testid]="'step-tests-' + step.order">
                    @for (test of step.knowledge_tests ?? []; track test.uuid) {
                      <span [class]="tag('b')" title="Teste de conhecimento">Teste: {{ test.name }}@if (can('update')) {<button type="button" class="ml-1 cursor-pointer opacity-70 hover:opacity-100" title="Remover teste da etapa" [attr.aria-label]="'Remover ' + test.name" (click)="unlink('knowledge', test)">✕</button>}</span>
                    }
                    @for (test of step.personality_tests ?? []; track test.uuid) {
                      <span [class]="tag('a')" title="Teste de personalidade">Personalidade: {{ test.name }}@if (can('update')) {<button type="button" class="ml-1 cursor-pointer opacity-70 hover:opacity-100" title="Remover teste da etapa" [attr.aria-label]="'Remover ' + test.name" (click)="unlink('personality', test)">✕</button>}</span>
                    }
                    @if (can('update') && record()['current_status'] !== 'finished') {
                      <button type="button" [class]="ui.btnLink" (click)="startLink(step, 'knowledge')" [attr.data-testid]="'link-knowledge-' + step.order">+ Teste de conhecimento</button>
                      <button type="button" [class]="ui.btnLink" (click)="startLink(step, 'personality')" [attr.data-testid]="'link-personality-' + step.order">+ Personalidade</button>
                    }
                  </div>
                  @if (linking()?.step === step.step_id) {
                    <form class="mx-2 mb-2 grid gap-2 rounded-md border border-line bg-soft p-2.5" (ngSubmit)="link()" data-testid="link-test-form">
                      <alg-select-box class="block w-full" mode="floating-label" [label]="linking()!.kind === 'knowledge' ? 'Testes de conhecimento' : 'Testes de personalidade'" name="tests" [data]="testOptions()" field-value="id" field-text="text" [filter]="true" multiple dropdown-parent="body" [(ngModel)]="chosen" data-testid="link-test-select" />
                      <div class="flex justify-end gap-2">
                        <button type="button" [class]="ui.btnOutline" (click)="linking.set(null)">Cancelar</button>
                        <button type="submit" [class]="ui.btnPrimary" [disabled]="!chosen.length || saving()" data-testid="link-test-save">Vincular</button>
                      </div>
                    </form>
                  }
                </li>
              } @empty {<li class="py-3 text-[12px] text-ink-3">Nenhuma etapa cadastrada.</li>}
            </ul>
          </div>
        </div>
      </section>
    }
  `,
})
export class ProcessOverviewComponent {
  readonly ui = ui;
  readonly tag = tag;
  readonly label = 'text-[10px] font-semibold uppercase tracking-[.045em] text-ink-3';

  readonly id = input.required<string>();
  readonly record = input.required<CrudRow>();
  /** Recarrega o registro e as abas depois de uma ação. */
  readonly reload = input<() => unknown>(() => undefined);

  private readonly api = inject(ApiResource);
  private readonly auth = inject(AuthStore);
  private readonly confirm = inject(ConfirmService);

  readonly data = signal<Overview | null>(null);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly open = signal<number | null>(null);
  readonly adding = signal(false);
  readonly saving = signal(false);
  cpf = '';
  skipRules = false;
  readonly copied = signal(false);
  readonly linking = signal<{ step: number; kind: TestKind } | null>(null);
  readonly testOptions = signal<TestOption[]>([]);
  chosen: number[] = [];

  readonly status = computed(() => STATUS[String(this.record()['current_status'])] ?? { label: String(this.record()['current_status'] ?? '—'), tone: 'n', hint: '' });

  readonly period = computed(() => {
    const start = Date.parse(String(this.record()['started_at'] ?? ''));
    const end = Date.parse(String(this.record()['ended_at'] ?? ''));
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0;
    return Math.round(Math.min(100, Math.max(0, ((Date.now() - start) / (end + DAY - start)) * 100)));
  });

  readonly kpis = computed(() => {
    const info = this.data();
    const row = this.record();
    if (!info) return [];
    const unlimited = Boolean(row['unlimited_places']);
    const make = (key: string, text: string, value: number, places: number, available: number, color: string) => ({
      key, label: text, value, available, color,
      percent: places > 0 ? Math.min(100, Math.round((value * 100) / places)) : 0,
      hint: unlimited ? 'Vagas ilimitadas' : `${available} vagas disponíveis`,
    });
    const list = [
      make('total', 'Total de inscritos', info.subscribers.total, Number(row['offered_places'] ?? 0), info.available.total, '#2f9e6b'),
      make('male', 'Masculinas', info.subscribers.male, Number(row['male_places'] ?? 0), info.available.male, '#3d6fa8'),
      make('female', 'Femininas', info.subscribers.female, Number(row['female_places'] ?? 0), info.available.female, '#b0568a'),
    ];
    if (Number(row['lgbt_places'] ?? 0) > 0) list.push(make('lgbt', 'LGBTQIA+', info.subscribers.lgbt, Number(row['lgbt_places']), info.available.lgbt, '#7a5cb8'));
    return list;
  });

  constructor() {
    effect(() => {
      const id = this.id();
      this.record();
      untracked(() => void this.load(id));
    });
  }

  can(action: string, module = 'selection-processes'): boolean { return this.auth.can()(module, action); }
  day(value: unknown): string { return shortDate(value); }
  isRunning(step: Step, info: Overview): boolean { return !step.executed && info.current_step?.order === step.order && this.record()['current_status'] === 'inProgress'; }

  async copy(url: unknown): Promise<void> {
    await navigator.clipboard?.writeText(String(url)).catch(() => undefined);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

  /** Testes da etapa (como os botões "Teste" e "Personalidade" das etapas na lista antiga). */
  async startLink(step: Step, kind: TestKind): Promise<void> {
    this.chosen = [];
    this.testOptions.set([]);
    this.linking.set({ step: step.step_id, kind });
    const linked = new Set((kind === 'knowledge' ? step.knowledge_tests : step.personality_tests)?.map(test => test.id) ?? []);
    try {
      const rows = await this.api.all<Record<string, any>>(kind === 'knowledge' ? 'knowledge-tests' : 'personality-tests', { active: 1 });
      this.testOptions.set(rows.filter(row => !linked.has(row['id'])).map(row => ({ id: row['id'], text: String(row['name'] ?? row['title'] ?? '#' + row['id']) })));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  async link(): Promise<void> {
    const target = this.linking();
    if (!target || !this.chosen.length) return;
    this.saving.set(true);
    this.error.set(null);
    try {
      const path = target.kind === 'knowledge' ? 'knowledge-tests' : 'personality-tests';
      await this.api.create(`selection-processes/${this.id()}/${path}`, { step_id: target.step, [target.kind === 'knowledge' ? 'knowledge_ids' : 'test_ids']: this.chosen });
      this.linking.set(null);
      this.flash('Teste vinculado à etapa.');
      await this.load(this.id());
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  async unlink(kind: TestKind, test: LinkedTest): Promise<void> {
    if (!await this.confirm.ask({ title: 'Remover teste da etapa', message: `Remover "${test.name}" desta etapa?`, confirmLabel: 'Remover', danger: true })) return;
    this.error.set(null);
    try {
      await this.api.remove(`selection-processes/${this.id()}/${kind === 'knowledge' ? 'knowledge-tests' : 'personality-tests'}`, test.uuid);
      this.flash('Teste removido da etapa.');
      await this.load(this.id());
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  toggleAdd(): void { this.adding.update(value => !value); this.cpf = ''; }

  async addApplicant(): Promise<void> {
    this.saving.set(true);
    this.error.set(null);
    try {
      await this.api.create(`selection-processes/${this.id()}/subscribers`, { cpf: this.cpf.trim(), ...(this.skipRules ? { skip_period: true, skip_birth: true } : {}) });
      this.flash('Candidato inscrito no processo.');
      this.adding.set(false);
      this.cpf = '';
      this.reload()();
    } catch (error: unknown) {
      const fields = Object.values(fieldErrors(error)).filter(Boolean);
      this.error.set(fields.length ? fields.join(' ') : apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  async finishStep(info: Overview): Promise<void> {
    const step = info.current_step;
    if (!await this.confirm.ask({ title: 'Finalizar etapa atual', message: `Os inscritos que não foram aprovados na etapa "${step?.name ?? 'atual'}" ficam de fora. Finalizar?`, confirmLabel: 'Finalizar' })) return;
    await this.post(`selection-processes/${this.id()}/next-step`, 'Etapa finalizada.');
  }

  async finishProcess(): Promise<void> {
    if (!await this.confirm.ask({ title: 'Finalizar processo', message: 'Encerrar o processo seletivo? Ele deixa de aceitar novas ações.', confirmLabel: 'Finalizar', danger: true })) return;
    await this.post(`selection-processes/${this.id()}/finalize`, 'Processo finalizado.');
  }

  private async post(path: string, done: string): Promise<void> {
    this.error.set(null);
    try {
      await this.api.create(path, {});
      this.flash(done);
      this.reload()();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  private async load(id: string): Promise<void> {
    try {
      const body = await this.api.get<Overview>(`selection-processes/${id}/overview`);
      this.data.set(body);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  private flash(message: string): void {
    this.notice.set(message);
    setTimeout(() => this.notice.set(null), 4000);
  }
}

import { ChangeDetectorRef, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { shortDate } from '../../../../core/format';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { tag, ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudOption, CrudRow } from '../../../crud/crud.models';

type Row = Record<string, any>;

const ATTEMPT_STATUS: Record<string, { label: string; tone: string }> = {
  not_started: { label: 'Não iniciado', tone: 'n' }, in_progress: { label: 'Em andamento', tone: 'b' }, paused: { label: 'Pausado', tone: 'a' }, completed: { label: 'Concluído', tone: 'g' }, reset: { label: 'Zerado', tone: 'r' },
};

/**
 * Aba "Interesses" do overview (`overview.personality`): aplicar um teste de personalidade a todos os aprendizes
 * ativos da turma, as aplicações (teste, data, respondidos) e, por aplicação, os aprendizes com o status, o
 * resultado, reaplicar e zerar.
 */
@Component({
  selector: 'app-class-personality-tab',
  standalone: true,
  imports: [FormsModule, SelectBox],
  template: `
    <div class="flex flex-col gap-3 p-3.5" data-testid="personality-tab">
      @if (notice()) {<div [class]="ui.notice" role="status">{{ notice() }}</div>}
      @if (error()) {<div [class]="ui.warning" role="alert">{{ error() }}</div>}
      @if (canApply()) {
        <div class="flex flex-wrap items-end gap-2">
          <div class="min-w-72">
            <alg-select-box mode="floating-label" label="Teste de personalidade" placeholder="Selecione..." dropdown-parent="body" [filter]="true"
                            [data]="tests()" field-value="id" field-text="text" name="test" [(ngModel)]="testId" data-testid="personality-test" />
          </div>
          <button type="button" [class]="ui.btnPrimary" [disabled]="!testId || busy()" (click)="apply()" data-testid="personality-apply">Aplicar teste</button>
        </div>
      }
      <table class="w-full border-collapse text-[12.5px]">
        <thead><tr class="text-left text-[10.5px] uppercase tracking-[.04em] text-ink-3"><th class="py-2 pr-2">Teste</th><th class="w-32 py-2 text-center">Aplicado em</th><th class="w-32 py-2 text-center">Respondidos</th><th class="w-24"></th></tr></thead>
        <tbody>
          @for (application of applications(); track application['test_id'] + application['applied_date']) {
            <tr class="border-t border-line">
              <td class="py-2 pr-2 font-medium text-ink">{{ application['test_name'] }}</td>
              <td class="py-2 text-center">{{ date(application['applied_date']) }}</td>
              <td class="py-2 text-center">{{ application['completed'] }} / {{ application['apprentices'] }}</td>
              <td class="py-2 text-right"><button type="button" [class]="ui.btnOutline" (click)="open(application)" [attr.data-testid]="'personality-open-' + $index">Aprendizes</button></td>
            </tr>
          } @empty {<tr><td colspan="4" class="py-6 text-center text-ink-3">{{ loading() ? 'Carregando…' : 'Nenhum teste aplicado nesta turma.' }}</td></tr>}
        </tbody>
      </table>
      @if (selected(); as application) {
        <section class="rounded-[10px] border border-line" data-testid="personality-attempts">
          <div class="flex items-center justify-between border-b border-line px-3 py-2">
            <strong class="text-[13px] text-ink">{{ application['test_name'] }} · {{ date(application['applied_date']) }}</strong>
            <button type="button" [class]="ui.btnLink" (click)="selected.set(null)">Fechar</button>
          </div>
          <table class="w-full border-collapse text-[12.5px]">
            <thead><tr class="text-left text-[10.5px] uppercase tracking-[.04em] text-ink-3"><th class="px-3 py-2">Aprendiz</th><th class="w-36 py-2 text-center">Status</th><th class="w-60"></th></tr></thead>
            <tbody>
              @for (attempt of attempts(); track attempt['id']) {
                <tr class="border-t border-line align-top">
                  <td class="px-3 py-2"><div class="font-medium text-ink">{{ attempt['apprentice']?.name }}</div><div class="text-[11px] text-ink-3">{{ attempt['apprentice']?.email }}</div>
                    @if (results()[attempt['id']]; as result) {
                      <ul class="mt-1.5 flex flex-col gap-1 text-[11.5px] text-ink-2" [attr.data-testid]="'personality-result-' + attempt['id']">
                        @for (message of result['messages'] ?? []; track message['trait']) {<li><strong>{{ message['trait'] }}</strong> ({{ message['score'] }}): {{ message['message'] ?? '—' }}</li>}
                        @empty {<li>Sem resultado calculado.</li>}
                      </ul>
                    }
                  </td>
                  <td class="py-2 text-center"><span [class]="tag(status(attempt).tone)">{{ status(attempt).label }}</span></td>
                  <td class="py-2 pr-3 text-right">
                    <div class="inline-flex flex-wrap justify-end gap-1">
                      @if (attempt['status'] === 'completed') {<button type="button" [class]="ui.btnOutline" (click)="result(attempt)" [attr.data-testid]="'personality-result-btn-' + attempt['id']">Resultado</button>}
                      @if (canApply()) {<button type="button" [class]="ui.btnOutline" (click)="action(attempt, 'reapply')">Reaplicar</button>}
                      @if (canReset()) {<button type="button" [class]="ui.btnOutline" (click)="action(attempt, 'reset')">Zerar</button>}
                    </div>
                  </td>
                </tr>
              } @empty {<tr><td colspan="3" class="py-6 text-center text-ink-3">Carregando…</td></tr>}
            </tbody>
          </table>
        </section>
      }
    </div>
  `,
})
export class ClassPersonalityTabComponent {
  readonly ui = ui;
  readonly tag = tag;
  readonly id = input.required<string>();
  readonly record = input<CrudRow | null>(null);
  private readonly api = inject(ApiResource);
  private readonly auth = inject(AuthStore);
  private readonly confirm = inject(ConfirmService);
  private readonly changes = inject(ChangeDetectorRef);

  testId: number | null = null;
  readonly tests = signal<CrudOption[]>([]);
  readonly applications = signal<Row[]>([]);
  readonly selected = signal<Row | null>(null);
  readonly attempts = signal<Row[]>([]);
  readonly results = signal<Record<number, Row>>({});
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly canApply = computed(() => this.auth.can()('personality-tests', 'create'));
  readonly canReset = computed(() => this.auth.can()('personality-tests', 'update'));

  constructor() {
    effect(() => {
      this.id();
      untracked(() => void this.load());
    });
  }

  date(value: unknown): string { return shortDate(value); }
  status(attempt: Row): { label: string; tone: string } { return ATTEMPT_STATUS[attempt['status']] ?? { label: attempt['status'] ?? '—', tone: 'n' }; }

  async apply(): Promise<void> {
    if (!await this.confirm.ask({ title: 'Aplicar teste', message: 'Aplicar este teste de personalidade a todos os aprendizes ativos da turma?', confirmLabel: 'Aplicar' })) return;
    await this.run(async () => {
      await this.api.create(`classes/${this.id()}/personality-attempts`, { test_id: this.testId, all: true });
      this.testId = null;
      return 'Teste aplicado à turma.';
    });
    await this.load();
  }

  async open(application: Row): Promise<void> {
    this.selected.set(application);
    this.attempts.set([]);
    this.results.set({});
    await this.run(async () => {
      this.attempts.set(await this.api.get<Row[]>(`classes/${this.id()}/personality-attempts/apprentices`, { test_id: application['test_id'], date: String(application['applied_date']).slice(0, 10) }));
      return null;
    });
  }

  async result(attempt: Row): Promise<void> {
    await this.run(async () => {
      const detail = await this.api.get<Row>(`personality-attempts/${attempt['id']}`);
      this.results.update(current => ({ ...current, [attempt['id']]: detail['result'] ?? {} }));
      return null;
    });
  }

  async action(attempt: Row, kind: 'reapply' | 'reset'): Promise<void> {
    const label = kind === 'reapply' ? 'Reaplicar' : 'Zerar';
    if (!await this.confirm.ask({ title: `${label} teste`, message: `${label} o teste de ${attempt['apprentice']?.name}?`, confirmLabel: label, danger: kind === 'reset' })) return;
    await this.run(async () => {
      await this.api.create(`personality-attempts/${attempt['id']}/${kind}`, {});
      return kind === 'reapply' ? 'Teste reaplicado.' : 'Teste zerado.';
    });
    const application = this.selected();
    if (application) await this.open(application);
    await this.load();
  }

  private async run(action: () => Promise<string | null>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    try {
      const message = await action();
      if (message) this.notice.set(message);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.busy.set(false);
      this.changes.markForCheck();
    }
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const [applications, tests] = await Promise.all([
        this.api.get<Row[]>(`classes/${this.id()}/personality-attempts`),
        this.tests().length || !this.canApply() ? Promise.resolve(null) : this.api.all<Row>('personality-tests'),
      ]);
      this.applications.set(applications);
      if (tests) this.tests.set(tests.map(test => ({ id: test['id'], text: test['title'] ?? test['name'] })));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
      this.changes.markForCheck();
    }
  }
}

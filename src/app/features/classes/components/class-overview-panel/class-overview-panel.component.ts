import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { apiUrl } from '../../../../core/api-url';
import { shortDate } from '../../../../core/format';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudAsideTableComponent } from '../../../crud/components/crud-aside-table/crud-aside-table.component';
import { CLASS_LIST_STATUS } from '../../../crud/classes.configs';
import { CrudRow } from '../../../crud/crud.models';
import { downloadPersonalityZip, exportClassResumes } from '../../class-exports';
import { OVERVIEW_ABSENCES, OVERVIEW_OCCURRENCES } from '../../overview/class-overview.configs';
import { ClassTransferComponent } from '../class-transfer/class-transfer.component';

type Row = Record<string, any>;
interface Totals { classrooms: number; exams: number; attendance_sheets: number; upcoming_attendance_sheets: number; subscribers: { total: number; female: number; male: number; others: number } }

/** Percentual do período da turma já decorrido, como o controller do legado (0 a 100, duas casas). */
export function classPeriodPercent(startedAt: unknown, endedAt: unknown, today = new Date()): number {
  const start = startedAt ? new Date(`${String(startedAt).slice(0, 10)}T00:00:00`) : null;
  const end = endedAt ? new Date(`${String(endedAt).slice(0, 10)}T00:00:00`) : null;
  if (!start || !end || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const day = 86_400_000;
  const total = Math.round((end.getTime() - start.getTime()) / day);
  const passed = Math.round((new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() - start.getTime()) / day);
  const percent = total > 0 ? (passed * 100) / total : 0;
  return Math.round(Math.max(0, Math.min(100, percent)) * 100) / 100;
}

/**
 * Cabeçalho do overview da turma (`Classes/Views/overview.php`): à esquerda Voltar, as ações (Ocorrências, Faltas,
 * Transferir Aprendiz(es), Currículos em ZIP e Testes de Personalidade), o status, a disponibilidade (período e
 * progresso) e as atividades socioeducativas; à direita o nome, o curso e os cartões Matriculados, Listas de
 * Presença e Avaliações.
 */
@Component({
  selector: 'app-class-overview-panel',
  standalone: true,
  template: `
    @if (notice()) {<div [class]="ui.notice" role="status" data-testid="overview-notice">{{ notice() }}</div>}
    @if (error()) {<div [class]="ui.warning" role="alert">{{ error() }}</div>}
    <section class="mb-3.5 grid gap-3.5 lg:grid-cols-[260px_minmax(0,1fr)]" data-testid="class-overview">
      <aside [class]="ui.card + ' flex flex-col'">
        <div class="flex flex-col gap-1.5 p-3.5">
          <div class="text-[10.5px] font-bold uppercase tracking-[.05em] text-ink-3">Ações</div>
          <button type="button" [class]="action" (click)="occurrences()" data-testid="overview-occurrences"><i class="pli-notepad-2" aria-hidden="true"></i>Ocorrências</button>
          <button type="button" [class]="action" (click)="absences()" data-testid="overview-absences"><i class="pli-calendar-4" aria-hidden="true"></i>Faltas</button>
          @if (canUpdate()) {<button type="button" [class]="action" (click)="transfer()" data-testid="overview-transfer"><i class="pli-left-right" aria-hidden="true"></i>Transferir Aprendiz(es)</button>}
          <button type="button" [class]="action" [disabled]="running() === 'resumes'" (click)="resumes()" data-testid="overview-resumes"><i class="pli-file-zip" aria-hidden="true"></i>{{ running() === 'resumes' ? 'Gerando…' : 'Currículos em ZIP' }}</button>
          @if (canPersonality()) {<button type="button" [class]="action" [disabled]="running() === 'personality'" (click)="personality()" data-testid="overview-personality"><i class="pli-brain-2" aria-hidden="true"></i>{{ running() === 'personality' ? 'Gerando…' : 'Testes de Personalidade' }}</button>}
        </div>
        <div class="border-t border-line p-3.5">
          <div class="text-[10.5px] font-bold uppercase tracking-[.05em] text-ink-3">Status</div>
          <p class="mt-1 text-[11px] text-ink-3">status da turma</p>
          <span [class]="tag(status().tone)" data-testid="overview-status">{{ status().label }}</span>
        </div>
        <div class="border-t border-line p-3.5">
          <div class="text-[10.5px] font-bold uppercase tracking-[.05em] text-ink-3">Disponibilidade</div>
          <p class="mt-1 text-[11px] text-ink-3">Período</p>
          <p class="text-[12.5px] text-ink"><strong>{{ date(record()['started_at']) }}</strong> à <strong>{{ record()['ended_at'] ? date(record()['ended_at']) : '-' }}</strong></p>
          <div class="mt-1.5 h-3.5 overflow-hidden rounded-full bg-chip" role="progressbar" [attr.aria-valuenow]="percent()" aria-valuemin="0" aria-valuemax="100">
            <div class="h-full bg-unip text-center text-[9px] leading-[14px] font-semibold text-white" [style.width.%]="percent()" data-testid="overview-percent">{{ percent().toFixed(2) }}%</div>
          </div>
        </div>
        <div class="border-t border-line p-3.5">
          <div class="text-[10.5px] font-bold uppercase tracking-[.05em] text-ink-3">Atividades Sócio Educativo</div>
          <ul class="mt-1.5 flex flex-col gap-1" data-testid="overview-classrooms">
            @for (room of classrooms(); track room['id']) {
              <li class="text-[12px] text-ink"><span class="font-semibold">{{ room['subject_name'] }}</span>@if (room['employee_name']) {<span class="block text-[11px] text-ink-3">{{ room['employee_name'] }}</span>}</li>
            } @empty {<li class="text-[12px] text-ink-3">Nenhuma atividade socioeducativa.</li>}
          </ul>
        </div>
      </aside>
      <div class="flex min-w-0 flex-col gap-3.5">
        <section [class]="ui.card + ' p-[18px]'">
          <h2 class="text-[16px] font-bold text-ink" data-testid="detail-title">Turma: {{ record()['name'] }}@if (record()['day_of_week']) { ({{ record()['day_of_week'] }})}</h2>
          <p class="mt-0.5 text-[12px] text-ink-3">Curso: {{ record()['course_name'] ?? '—' }}</p>
        </section>
        <div class="grid gap-3.5 md:grid-cols-3">
          <section [class]="ui.card + ' p-[18px]'" data-testid="overview-card-subscribers">
            <div class="text-[11px] font-semibold uppercase tracking-[.04em] text-ink-3">Matriculados</div>
            <div class="mt-1 text-[26px] font-light text-ink">{{ totals()?.subscribers?.total ?? '…' }}</div>
            <div class="mt-1 flex flex-wrap gap-x-3 text-[11px] text-ink-3">
              <span>Mulher: <strong class="text-ink">{{ totals()?.subscribers?.female ?? 0 }}</strong></span>
              <span>Homem: <strong class="text-ink">{{ totals()?.subscribers?.male ?? 0 }}</strong></span>
              <span>LGBTQIA+: <strong class="text-ink">{{ totals()?.subscribers?.others ?? 0 }}</strong></span>
            </div>
          </section>
          <section [class]="ui.card + ' p-[18px]'" data-testid="overview-card-sheets">
            <div class="text-[11px] font-semibold uppercase tracking-[.04em] text-ink-3">Listas de Presença</div>
            <div class="mt-1 text-[26px] font-light text-ink">{{ totals()?.attendance_sheets ?? '…' }}</div>
            <div class="mt-1 text-[11px] text-ink-3">A partir de hoje: <strong class="text-ink">{{ totals()?.upcoming_attendance_sheets ?? 0 }}</strong></div>
          </section>
          <section [class]="ui.card + ' p-[18px]'" data-testid="overview-card-exams">
            <div class="text-[11px] font-semibold uppercase tracking-[.04em] text-ink-3">Avaliações</div>
            <div class="mt-1 text-[26px] font-light text-ink">{{ totals()?.exams ?? '…' }}</div>
            <div class="mt-1 text-[11px] text-ink-3">Atividades socioeducativas: <strong class="text-ink">{{ totals()?.classrooms ?? 0 }}</strong></div>
          </section>
        </div>
      </div>
    </section>
  `,
})
export class ClassOverviewPanelComponent {
  readonly ui = ui;
  readonly tag = tag;
  readonly action = `${ui.btnOutline} w-full justify-start gap-2`;
  readonly id = input.required<string>();
  readonly record = input.required<CrudRow>();
  readonly reload = input<() => Promise<void>>();

  private readonly api = inject(ApiResource);
  private readonly http = inject(HttpClient);
  private readonly aside = inject(AsideService);
  private readonly auth = inject(AuthStore);
  private readonly changes = inject(ChangeDetectorRef);

  readonly totals = signal<Totals | null>(null);
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly running = signal<string | null>(null);
  readonly canUpdate = computed(() => this.auth.can()('classes', 'update'));
  readonly canPersonality = computed(() => this.auth.can()('personality-tests', 'view'));
  readonly status = computed(() => CLASS_LIST_STATUS[String(this.record()['status'] ?? '')] ?? { label: '...', tone: 'n' });
  readonly percent = computed(() => classPeriodPercent(this.record()['started_at'], this.record()['ended_at']));
  readonly classrooms = computed<Row[]>(() => (this.record()['classrooms'] as Row[] | undefined) ?? []);

  constructor() {
    effect(() => {
      const id = this.id();
      this.record();
      untracked(() => void this.loadTotals(id));
    });
  }

  date(value: unknown): string { return shortDate(value); }

  occurrences(): void {
    this.aside.open(CrudAsideTableComponent, {
      inputs: { config: { ...OVERVIEW_OCCURRENCES, params: { class_id: Number(this.id()) } } },
      title: `Ocorrências · ${this.record()['name']}`, target: 'custom', size: EAsideCustomSize.w60, id: `class-occurrences-${this.id()}`,
    });
  }

  absences(): void {
    this.aside.open(CrudAsideTableComponent, {
      inputs: { config: { ...OVERVIEW_ABSENCES, params: { class_id: Number(this.id()) } } },
      title: `Faltas · ${this.record()['name']}`, target: 'custom', size: EAsideCustomSize.w60, id: `class-absences-${this.id()}`,
    });
  }

  transfer(): void {
    this.aside.open(ClassTransferComponent, {
      inputs: { classId: Number(this.id()) },
      outputs: { changed: () => { this.notice.set('Aprendiz(es) transferido(s).'); void this.reload()?.(); } },
      title: 'Transferir aprendiz(es)', target: 'custom', size: EAsideCustomSize.w40, id: `class-transfer-${this.id()}`,
    });
  }

  async resumes(): Promise<void> {
    await this.run('resumes', () => exportClassResumes((path, params) => this.api.get(path, params ?? {}), this.record()));
  }

  async personality(): Promise<void> {
    const classId = Number(this.id());
    await this.run('personality', () => downloadPersonalityZip(async () => {
      const response = await firstValueFrom(this.http.get<{ data: Row[]; meta?: { active_apprentices?: number } }>(apiUrl(`classes/${classId}/personality-attempts/export`)));
      return { items: response.data ?? [], active: Number(response.meta?.active_apprentices ?? 0) };
    }, classId));
  }

  private async run(name: string, action: () => Promise<string>): Promise<void> {
    this.running.set(name);
    this.notice.set(null);
    this.error.set(null);
    try {
      this.notice.set(await action());
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.running.set(null);
      this.changes.markForCheck();
    }
  }

  private async loadTotals(id: string): Promise<void> {
    try {
      const overview = await this.api.get<{ totals: Totals }>(`classes/${id}/overview`);
      this.totals.set(overview.totals);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
    this.changes.markForCheck();
  }
}

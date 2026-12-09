import { ChangeDetectorRef, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { shortDate } from '../../../../core/format';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudAsideTableComponent } from '../../../crud/components/crud-aside-table/crud-aside-table.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { CrudRow } from '../../../crud/crud.models';
import { StatTileComponent } from '../stat-tile/stat-tile.component';
import { exportClassResumes } from '../../class-exports';
import { OVERVIEW_ABSENCES, OVERVIEW_OCCURRENCES } from '../../overview/class-overview.configs';
import { ClassTransferComponent } from '../class-transfer/class-transfer.component';
import { ClassClassroomsAsideComponent } from '../class-classrooms-aside/class-classrooms-aside.component';
import { Router } from '@angular/router';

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
 * Cabeçalho do overview da turma (`Classes/Views/overview.php`): nome, curso, status e progresso do período; os
 * cartões Matriculados (Mulher/Homem/LGBTQIA+), Listas de Presença e Avaliações; a barra de ações (Ocorrências,
 * Faltas, Transferir Aprendiz(es), Currículos em ZIP e Testes de Personalidade) e as atividades socioeducativas.
 */
@Component({
  selector: 'app-class-overview-panel',
  standalone: true,
  imports: [StatTileComponent, StatusBadgeComponent],
  templateUrl: './class-overview-panel.component.html',
  styleUrl: './class-overview-panel.component.css',
})
export class ClassOverviewPanelComponent {
  readonly ui = ui;
  readonly tag = tag;
  readonly action = `${ui.btnOutline} gap-2`;
  readonly id = input.required<string>();
  readonly record = input.required<CrudRow>();
  readonly reload = input<() => Promise<void>>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private readonly auth = inject(AuthStore);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly router = inject(Router);

  readonly totals = signal<Totals | null>(null);
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly running = signal<string | null>(null);
  readonly canUpdate = computed(() => this.auth.can()('classes', 'update'));
  readonly canPersonality = computed(() => this.auth.can()('personality-tests', 'view'));
  readonly percent = computed(() => classPeriodPercent(this.record()['started_at'], this.record()['ended_at']));
  readonly classrooms = computed<Row[]>(() => (this.record()['classrooms'] as Row[] | undefined) ?? []);
  /** Divisão dos matriculados por gênero, em % do total (para a barra dos cartões). */
  readonly split = computed(() => {
    const people = this.totals()?.subscribers;
    const total = people?.total ?? 0;
    const share = (count: number | undefined) => (total ? ((count ?? 0) * 100) / total : 0);
    return { female: share(people?.female), male: share(people?.male), others: share(people?.others) };
  });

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
      inputs: { config: { ...OVERVIEW_OCCURRENCES, params: { class_id: this.id() } } },
      title: `Ocorrências · ${this.record()['name']}`, target: 'custom', size: EAsideCustomSize.w60, id: `class-occurrences-${this.id()}`,
    });
  }

  absences(): void {
    this.aside.open(CrudAsideTableComponent, {
      inputs: { config: { ...OVERVIEW_ABSENCES, params: { class_id: this.id() } } },
      title: `Faltas · ${this.record()['name']}`, target: 'custom', size: EAsideCustomSize.w60, id: `class-absences-${this.id()}`,
    });
  }

  transfer(): void {
    this.aside.open(ClassTransferComponent, {
      inputs: { classId: this.id() },
      outputs: { changed: () => { this.notice.set('Aprendiz(es) transferido(s).'); void this.reload()?.(); } },
      title: 'Transferir aprendiz(es)', target: 'custom', size: EAsideCustomSize.w40, id: `class-transfer-${this.id()}`,
    });
  }

  async resumes(): Promise<void> {
    await this.run('resumes', () => exportClassResumes((path, params) => this.api.get(path, params ?? {}), this.record()));
  }

  /** Como o legado (`js-open-personality-tab`): abre a aba Interesses da turma. */
  personality(): void {
    void this.router.navigate([], { queryParams: { aba: 'personality' }, queryParamsHandling: 'merge' });
  }

  /** Atividades socioeducativas e seus educadores no painel lateral. */
  rooms(): void {
    this.aside.open(ClassClassroomsAsideComponent, {
      inputs: { rooms: this.classrooms() },
      title: 'Atividades socioeducativas', target: 'custom', size: EAsideCustomSize.w30, id: `class-rooms-${this.id()}`,
    });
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

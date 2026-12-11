import { Component, computed, effect, inject, input, untracked } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { shortDate } from '../../../../core/format';
import { tag, ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudAsideTableComponent } from '../../../crud/components/crud-aside-table/crud-aside-table.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { CrudRow } from '../../../crud/models/crud.models';
import { StatTileComponent } from '../stat-tile/stat-tile.component';
import { classPeriodPercent } from '../../class.utils';
import { OVERVIEW_ABSENCES, OVERVIEW_OCCURRENCES } from '../../configs/class-overview.configs';
import { ClassTransferComponent } from '../class-transfer/class-transfer.component';
import { ClassClassroomsAsideComponent } from '../class-classrooms-aside/class-classrooms-aside.component';
import { Router } from '@angular/router';
import { Row } from '../../models/class-overview-panel.models';
import { ClassOverviewPanelStore } from '../../states/class-overview-panel.store';

/**
 * Cabeçalho do overview da turma (`Classes/Views/overview.php`): nome, curso, status e progresso do período; os
 * cartões Matriculados (Mulher/Homem/LGBTQIA+), Listas de Presença e Avaliações; a barra de ações (Ocorrências,
 * Faltas, Transferir Aprendiz(es), Currículos em ZIP e Testes de Personalidade) e as atividades socioeducativas.
 *
 * É uma aba montada pela tela da turma, por isso tem a própria store.
 */
@Component({
  selector: 'app-class-overview-panel',
  standalone: true,
  imports: [StatTileComponent, StatusBadgeComponent],
  providers: [ClassOverviewPanelStore],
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

  private readonly store = inject(ClassOverviewPanelStore);
  private readonly aside = inject(AsideService);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  readonly totals = this.store.totals;
  readonly notice = this.store.notice;
  readonly error = this.store.error;
  readonly running = this.store.running;
  readonly split = this.store.split;
  readonly isTeacher = this.auth.isTeacher;
  readonly canUpdate = this.auth.canManageClasses;
  readonly canPersonality = computed(() => !this.auth.isTeacher() && this.auth.can()('personality-tests', 'view'));
  readonly percent = computed(() => classPeriodPercent(this.record()['started_at'], this.record()['ended_at']));
  readonly classrooms = computed<Row[]>(() => (this.record()['classrooms'] as Row[] | undefined) ?? []);

  constructor() {
    effect(() => {
      const id = this.id();
      this.record();
      untracked(() => void this.store.loadTotals(id));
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
      outputs: { changed: () => { this.store.setNotice('Aprendiz(es) transferido(s).'); void this.reload()?.(); } },
      title: 'Transferir aprendiz(es)', target: 'custom', size: EAsideCustomSize.w40, id: `class-transfer-${this.id()}`,
    });
  }

  resumes(): void { void this.store.exportResumes(this.record()); }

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
}

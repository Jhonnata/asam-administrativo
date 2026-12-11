import { Component, computed, inject, input, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { ApprenticeRelationFormComponent } from '../../../apprentices/components/apprentice-relation-form/apprentice-relation-form.component';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudTableComponent } from '../../../crud/components/crud-table/crud-table.component';
import { CrudConfig, CrudRow } from '../../../crud/models/crud.models';
import { CertificateIssueComponent } from '../certificate-issue/certificate-issue.component';
import { OVERVIEW_SUBSCRIBERS, subscriberContractDetail } from '../../configs/class-overview.configs';
import { AttendanceSheetFormComponent } from '../attendance-sheet-form/attendance-sheet-form.component';
import { SubscriberLessonsComponent } from '../subscriber-lessons/subscriber-lessons.component';
import { SubscriberClassroomsComponent } from '../subscriber-classrooms/subscriber-classrooms.component';
import { SubscriberScheduleComponent } from '../subscriber-schedule/subscriber-schedule.component';
import { CrudBadge } from '../../../crud/models/crud.models';
import { StatusCatalogs } from '../../../../shared/services/status-catalogs';
import { PublicId } from '../../../../core/public-id';
import { ClassSubscribersTabStore } from '../../states/class-subscribers-tab.store';

/**
 * Aba "Matriculados" do overview (`tb-subscribers`): aprendiz (foto, CPF e frequência), sexo, turma(s), contrato,
 * email, horário (ambientação), carga do contrato (turma de empresa) e status editáveis na linha, com Temas,
 * Criar Ocorrência, Boletim, Desempenho, Gerar Certificado e Remover. "Mostrar Concluídos", Matricular Aprendiz,
 * Gerar Lista de Presença e Gerar Crachás na barra.
 *
 * É uma aba montada pela tela da turma, por isso tem a própria store.
 */
@Component({
  selector: 'app-class-subscribers-tab',
  standalone: true,
  imports: [CrudTableComponent],
  providers: [ClassSubscribersTabStore],
  templateUrl: './class-subscribers-tab.component.html',
})
export class ClassSubscribersTabComponent {
  readonly ui = ui;
  readonly id = input.required<string>();
  readonly record = input<CrudRow | null>(null);
  private readonly table = viewChild(CrudTableComponent);
  private readonly aside = inject(AsideService);
  private readonly router = inject(Router);
  private readonly store = inject(ClassSubscribersTabStore);
  private readonly auth = inject(AuthStore);
  private readonly catalogs = inject(StatusCatalogs);

  readonly showConcluded = this.store.showConcluded;
  readonly params = this.store.params;
  readonly notice = this.store.notice;
  readonly error = this.store.error;
  readonly badging = this.store.badging;
  readonly setShowConcluded = this.store.setShowConcluded;
  readonly isTeacher = this.auth.isTeacher;
  readonly canUpdate = this.auth.canManageClasses;
  readonly canLaunch = this.auth.canLaunchClasses;

  readonly config = computed<CrudConfig>(() => {
    const record = this.record() ?? {};
    const editable = this.canUpdate();
    const teacher = this.isTeacher();
    const canOccur = this.auth.can()('apprentices', 'create');
    const badges = (row: CrudRow): CrudBadge[] => {
      const id = row['apprentice']?.id;
      const lessons = Number(row['attendance']?.average_attended ?? 0);
      const list: CrudBadge[] = [{ text: `${lessons.toFixed(1)}%`, tone: lessons >= 100 ? 'g' : 'b', title: 'Temas', run: () => this.lessons(row), testid: `subscriber-lessons-${id}` }];
      if (record['ambiance']) list.push({ text: row['class_time'] || 'Horário', tone: 'n', title: editable ? 'Informe o Horário' : 'Horário', run: editable ? () => this.schedule(row, 'class_time') : undefined, testid: `subscriber-time-${id}` });
      if (record['only_with_contract']) list.push({ text: row['contract_workload'] || 'Carga', tone: String(row['contract_workload'] ?? '').startsWith('4') ? 'a' : 'n', title: editable ? 'Carga do contrato (clique para editar)' : 'Carga do contrato', run: editable ? () => this.schedule(row, 'contract_workload') : undefined, testid: `subscriber-workload-${id}` });
      return list;
    };
    return {
      ...OVERVIEW_SUBSCRIBERS,
      allow: teacher ? { create: false, update: false, delete: false } : undefined,
      columns: OVERVIEW_SUBSCRIBERS.columns.map(column => (column.key === 'name' ? { ...column, badges }
        : column.key === 'contract' ? { ...column, detail: (row: CrudRow) => subscriberContractDetail(row, code => this.catalogs.find('contract-status', code).text) } : column)),
      rowActions: [
        { label: 'Atividades', icon: 'folders', run: row => this.classrooms(row) },
        { label: 'Temas', icon: 'book', run: row => this.lessons(row) },
        { label: 'Criar Ocorrência', icon: 'plus', action: teacher ? 'view' : 'update', hide: () => teacher && !canOccur, run: row => this.occurrence(row) },
        { label: 'Boletim', icon: 'eye', hide: () => teacher, run: row => this.reportCard(row) },
        { label: 'Desempenho', icon: 'badge', hide: () => teacher, run: row => this.performance(row) },
        { label: 'Gerar Certificado', icon: 'download', action: 'update', run: row => this.certificate(row) },
      ],
    };
  });

  private open(component: any, inputs: Record<string, unknown>, title: string, size = EAsideCustomSize.w50, reloadOn?: string): false {
    this.aside.open(component, {
      inputs,
      outputs: reloadOn ? { [reloadOn]: () => this.table()?.reload() } : {},
      title, target: 'custom', size, id: `class-${this.id()}-${title}`,
    });
    return false;
  }

  private apprentice(row: CrudRow): { id: PublicId; name: string } { return { id: String(row['apprentice']?.id ?? ''), name: String(row['apprentice']?.name ?? '') }; }

  lessons(row: CrudRow): false {
    const { id, name } = this.apprentice(row);
    return this.open(SubscriberLessonsComponent, { classId: this.id(), apprenticeId: id, lessons: row['lessons'] ?? [] }, `Temas · ${name}`, EAsideCustomSize.w40, 'changed');
  }

  /** Médias por atividade socioeducativa e "Adicionar Aprendiz na disciplina" (o detalhe da linha no legado). */
  classrooms(row: CrudRow): false {
    const { id, name } = this.apprentice(row);
    return this.open(SubscriberClassroomsComponent, { classId: this.id(), apprenticeId: id, canUpdate: this.canUpdate() }, `Atividades · ${name}`, EAsideCustomSize.w50, 'changed');
  }

  schedule(row: CrudRow, field: 'class_time' | 'contract_workload'): void {
    const { id, name } = this.apprentice(row);
    this.aside.open(SubscriberScheduleComponent, {
      inputs: { classId: this.id(), apprenticeId: id, field, current: row[field] ?? null },
      outputs: { saved: () => { this.aside.closeByContentId(`schedule-${id}`, 'custom'); this.store.setNotice(field === 'class_time' ? 'Horário salvo.' : 'Carga do contrato salva.'); this.table()?.reload(); } },
      title: `${field === 'class_time' ? 'Horário' : 'Carga do contrato'} · ${name}`, target: 'custom', size: EAsideCustomSize.w30, id: `schedule-${id}`,
    });
  }

  occurrence(row: CrudRow): false {
    const { id, name } = this.apprentice(row);
    return this.open(ApprenticeRelationFormComponent, { kind: 'occurrences', apprenticeId: String(id) }, `Criar ocorrência · ${name}`, EAsideCustomSize.w50, 'saved');
  }

  reportCard(row: CrudRow): false {
    void this.router.navigate(['/turmas', this.id(), 'aprendizes', this.apprentice(row).id, 'boletim']);
    return false;
  }

  performance(row: CrudRow): false {
    void this.router.navigate(['/turmas', this.id(), 'aprendizes', this.apprentice(row).id, 'desempenho']);
    return false;
  }

  certificate(row: CrudRow): false {
    const { id, name } = this.apprentice(row);
    return this.open(CertificateIssueComponent, { classId: this.id(), apprenticeId: id }, `Gerar certificado · ${name}`, EAsideCustomSize.w50, 'issued');
  }

  newSheet(): void {
    this.aside.open(AttendanceSheetFormComponent, {
      inputs: { classId: this.id() },
      outputs: { changed: () => this.store.setNotice('Lista de presença gerada.') },
      title: 'Gerar lista de presença', target: 'custom', size: EAsideCustomSize.w40, id: `class-${this.id()}-sheet`,
    });
  }

  badges(): void { void this.store.generateBadges(this.id(), String(this.record()?.['name'] ?? '')); }
}

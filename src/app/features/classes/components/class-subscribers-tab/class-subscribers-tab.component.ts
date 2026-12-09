import { ChangeDetectorRef, Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { QueryValue } from '../../../../core/v2-table';
import { Router } from '@angular/router';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { save } from '../../../../shared/utils/table-export';
import { PdfLine, textPdf } from '../../../../shared/utils/text-pdf';
import { ApprenticeRelationFormComponent } from '../../../apprentices/components/apprentice-relation-form/apprentice-relation-form.component';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudTableComponent } from '../../../crud/components/crud-table/crud-table.component';
import { CrudConfig, CrudRow } from '../../../crud/crud.models';
import { CertificateIssueComponent } from '../certificate-issue/certificate-issue.component';
import { OVERVIEW_SUBSCRIBERS, subscriberContractDetail } from '../../overview/class-overview.configs';
import { AttendanceSheetFormComponent } from '../attendance-sheet-form/attendance-sheet-form.component';
import { SubscriberLessonsComponent } from '../subscriber-lessons/subscriber-lessons.component';
import { SubscriberClassroomsComponent } from '../subscriber-classrooms/subscriber-classrooms.component';
import { SubscriberScheduleComponent } from '../subscriber-schedule/subscriber-schedule.component';
import { CrudBadge } from '../../../crud/crud.models';
import { StatusCatalogs } from '../../../../shared/services/status-catalogs';

type Row = Record<string, any>;

/**
 * Aba "Matriculados" do overview (`tb-subscribers`): aprendiz (foto, CPF e frequência), sexo, turma(s), contrato,
 * email, horário (ambientação), carga do contrato (turma de empresa) e status editáveis na linha, com Temas,
 * Criar Ocorrência, Boletim, Desempenho, Gerar Certificado e Remover. "Mostrar Concluídos", Matricular Aprendiz,
 * Gerar Lista de Presença e Gerar Crachás na barra.
 */
@Component({
  selector: 'app-class-subscribers-tab',
  standalone: true,
  imports: [CrudTableComponent],
  template: `
    @if (notice()) {<div [class]="ui.notice + ' mx-3 mt-3'" role="status">{{ notice() }}</div>}
    @if (error()) {<div [class]="ui.warning + ' mx-3 mt-3'" role="alert">{{ error() }}</div>}
    <div class="flex flex-wrap items-center justify-between gap-2 px-3 pt-3" data-testid="subscribers-toolbar">
      <div [class]="ui.segTabs" role="group" aria-label="Filtro">
        <button type="button" [class]="ui.segTab" [attr.aria-pressed]="!showConcluded()" (click)="showConcluded.set(false)">Em andamento</button>
        <button type="button" [class]="ui.segTab" [attr.aria-pressed]="showConcluded()" (click)="showConcluded.set(true)" data-testid="subscribers-concluded">Mostrar Concluídos</button>
      </div>
      <div class="flex flex-wrap gap-2">
        @if (canUpdate()) {<button type="button" [class]="ui.btnOutline" (click)="newSheet()" data-testid="subscribers-sheet">Gerar Lista de Presença</button>}
        <button type="button" [class]="ui.btnOutline" [disabled]="badging()" (click)="badges()" data-testid="subscribers-badges">{{ badging() ? 'Gerando…' : 'Gerar Crachás' }}</button>
      </div>
    </div>
    <app-crud-table [config]="config()" [pathParams]="{ id: id() }" [extraParams]="params()" />
  `,
})
export class ClassSubscribersTabComponent {
  readonly ui = ui;
  readonly id = input.required<string>();
  readonly record = input<CrudRow | null>(null);
  private readonly table = viewChild(CrudTableComponent);
  private readonly aside = inject(AsideService);
  private readonly router = inject(Router);
  private readonly api = inject(ApiResource);
  private readonly auth = inject(AuthStore);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly catalogs = inject(StatusCatalogs);

  readonly showConcluded = signal(false);
  readonly params = computed<Record<string, QueryValue>>(() => (this.showConcluded() ? { include_concluded: 1 } : {} as Record<string, QueryValue>));
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly badging = signal(false);
  readonly canUpdate = computed(() => this.auth.can()('classes', 'update'));

  readonly config = computed<CrudConfig>(() => {
    const record = this.record() ?? {};
    const editable = this.canUpdate();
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
      columns: OVERVIEW_SUBSCRIBERS.columns.map(column => (column.key === 'name' ? { ...column, badges }
        : column.key === 'contract' ? { ...column, detail: (row: CrudRow) => subscriberContractDetail(row, code => this.catalogs.find('contract-status', code).text) } : column)),
      rowActions: [
        { label: 'Atividades', icon: 'folders', run: row => this.classrooms(row) },
        { label: 'Temas', icon: 'book', run: row => this.lessons(row) },
        { label: 'Criar Ocorrência', icon: 'plus', action: 'update', run: row => this.occurrence(row) },
        { label: 'Boletim', icon: 'eye', run: row => this.reportCard(row) },
        { label: 'Desempenho', icon: 'badge', run: row => this.performance(row) },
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

  private apprentice(row: CrudRow): { id: number; name: string } { return { id: Number(row['apprentice']?.id), name: String(row['apprentice']?.name ?? '') }; }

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
      outputs: { saved: () => { this.aside.closeByContentId(`schedule-${id}`, 'custom'); this.notice.set(field === 'class_time' ? 'Horário salvo.' : 'Carga do contrato salva.'); this.table()?.reload(); this.changes.markForCheck(); } },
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
      outputs: { changed: () => { this.notice.set('Lista de presença gerada.'); this.changes.markForCheck(); } },
      title: 'Gerar lista de presença', target: 'custom', size: EAsideCustomSize.w40, id: `class-${this.id()}-sheet`,
    });
  }

  /** "Gerar Crachás" (`createNameTags`): um crachá por página com o nome (primeiro e último), o CPF e a turma. */
  async badges(): Promise<void> {
    this.badging.set(true);
    this.error.set(null);
    this.notice.set(null);
    try {
      const rows = await this.api.get<Row[]>(`classes/${this.id()}/subscribers`, { all: 1 });
      if (!rows.length) throw new Error('Nenhum aprendiz matriculado nesta turma.');
      const className = String(this.record()?.['name'] ?? '');
      const pages: PdfLine[][] = rows.map(row => {
        const parts = String(row['apprentice']?.name ?? '').trim().split(/\s+/);
        const short = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1]}` : parts[0];
        return [
          { text: short, size: 30, bold: true, gap: 160 },
          { text: String(row['apprentice']?.name ?? ''), size: 13, gap: 12 },
          { text: `CPF: ${row['apprentice']?.cpf ?? '***.***.***-**'}`, size: 12, gap: 8 },
          { text: className, size: 12, color: '#25476a', gap: 8 },
        ];
      });
      save(new Blob([textPdf(pages)], { type: 'application/pdf' }), `crachas-${this.id()}.pdf`);
      this.notice.set(`${rows.length} crachá(s) gerado(s).`);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.badging.set(false);
      this.changes.markForCheck();
    }
  }
}

import { ChangeDetectorRef, Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { QueryValue } from '../../../../core/v2-table';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { save } from '../../../../shared/utils/table-export';
import { PdfLine, textPdf } from '../../../../shared/utils/text-pdf';
import { ApprenticeCoursesComponent } from '../../../apprentices/components/apprentice-courses/apprentice-courses.component';
import { ApprenticeRelationFormComponent } from '../../../apprentices/components/apprentice-relation-form/apprentice-relation-form.component';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudTableComponent } from '../../../crud/components/crud-table/crud-table.component';
import { CrudConfig, CrudRow } from '../../../crud/crud.models';
import { CertificateIssueComponent } from '../certificate-issue/certificate-issue.component';
import { OVERVIEW_SUBSCRIBERS } from '../../overview/class-overview.configs';
import { AttendanceSheetFormComponent } from '../attendance-sheet-form/attendance-sheet-form.component';
import { SubscriberLessonsComponent } from '../subscriber-lessons/subscriber-lessons.component';
import { SubscriberReportCardComponent } from '../subscriber-report-card/subscriber-report-card.component';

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
      <label class="inline-flex items-center gap-2 text-[12.5px] text-ink">
        <input type="checkbox" class="size-4 accent-unip" [checked]="showConcluded()" (change)="showConcluded.set($any($event.target).checked)" data-testid="subscribers-concluded" /> Mostrar Concluídos
      </label>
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
  private readonly api = inject(ApiResource);
  private readonly auth = inject(AuthStore);
  private readonly changes = inject(ChangeDetectorRef);

  readonly showConcluded = signal(false);
  readonly params = computed<Record<string, QueryValue>>(() => (this.showConcluded() ? { include_concluded: 1 } : {} as Record<string, QueryValue>));
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly badging = signal(false);
  readonly canUpdate = computed(() => this.auth.can()('classes', 'update'));

  readonly config = computed<CrudConfig>(() => {
    const record = this.record() ?? {};
    const hidden = new Set([...(record['ambiance'] ? [] : ['class_time']), ...(record['only_with_contract'] ? [] : ['contract_workload'])]);
    return {
      ...OVERVIEW_SUBSCRIBERS,
      columns: OVERVIEW_SUBSCRIBERS.columns.filter(column => !hidden.has(column.key)),
      rowActions: [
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
    return this.open(SubscriberLessonsComponent, { classId: Number(this.id()), apprenticeId: id, lessons: row['lessons'] ?? [] }, `Temas · ${name}`, EAsideCustomSize.w40, 'changed');
  }

  occurrence(row: CrudRow): false {
    const { id, name } = this.apprentice(row);
    return this.open(ApprenticeRelationFormComponent, { kind: 'occurrences', apprenticeId: String(id) }, `Criar ocorrência · ${name}`, EAsideCustomSize.w50, 'saved');
  }

  reportCard(row: CrudRow): false {
    const { id, name } = this.apprentice(row);
    return this.open(SubscriberReportCardComponent, { classId: Number(this.id()), apprenticeId: id }, `Boletim · ${name}`, EAsideCustomSize.w60);
  }

  performance(row: CrudRow): false {
    const { id, name } = this.apprentice(row);
    return this.open(ApprenticeCoursesComponent, { apprenticeId: String(id), classes: [{ id: Number(this.id()), name: String(this.record()?.['name'] ?? '') }] }, `Desempenho · ${name}`, EAsideCustomSize.w60);
  }

  certificate(row: CrudRow): false {
    const { id, name } = this.apprentice(row);
    return this.open(CertificateIssueComponent, { classId: Number(this.id()), apprenticeId: id }, `Gerar certificado · ${name}`, EAsideCustomSize.w50, 'issued');
  }

  newSheet(): void {
    this.aside.open(AttendanceSheetFormComponent, {
      inputs: { classId: Number(this.id()) },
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

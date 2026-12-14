import { Component, computed, effect, inject, untracked, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { StatusFilterComponent, statusParams } from '@shared/components/status-filter/status-filter.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { ReportCardsComponent } from '../../components/report-cards/report-cards.component';
import { ReportEditorComponent } from '../../components/report-editor/report-editor.component';
import { ReportSqlComponent } from '../../components/report-sql/report-sql.component';
import { ReportTableComponent } from '../../components/report-table/report-table.component';
import { reportColumns } from '../../configs/reports.configs';
import { Report, ReportValue } from '../../models/reports.models';
import { ReportsStore } from '../../states/reports.store';

/** Relatórios: os cartões para todos e o cadastro para quem pode editar. */
@Component({
  selector: 'app-reports-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ReportCardsComponent, ReportTableComponent, StatusFilterComponent],
  providers: [ReportsStore],
  templateUrl: './reports-page.component.html',
})
export class ReportsPageComponent {
  readonly ui = ui;
  readonly store = inject(ReportsStore);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);
  private readonly table = viewChild(ReportTableComponent);

  readonly remote = v2Table('reports', () => statusParams(this.store.status()));
  readonly columns = computed(() => reportColumns(this.store.permissions().update && this.store.status() !== 'deleted'));

  constructor() {
    void this.store.loadCards();
    effect(() => {
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: Report | null): void {
    void this.store.openEditor(record?.id ?? null);
    this.aside.open(ReportEditorComponent, {
      inputs: { state: this.store.editor, profiles: this.store.profiles },
      outputs: {
        submitted: (value: ReportValue) => void this.save(record, value),
        checked: (text: string) => void this.store.check(text),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? `Editar Relatório · ${record.name}` : 'Cadastrar Relatório',
      target: 'custom',
      size: EAsideCustomSize.w50,
      id: `report-${record?.id ?? 'new'}`,
    });
  }

  sql(record: Report): void {
    void this.store.loadSql(record.id);
    this.aside.open(ReportSqlComponent, { inputs: { state: this.store.sql }, title: `SQL · ${record.name}`, target: 'custom', size: EAsideCustomSize.w50, id: `report-sql-${record.id}` });
  }

  async execute(record: Report): Promise<void> {
    if (await this.confirm.ask({ title: 'Executar Relatório', message: `Abrir "${record.name}" para escolher os filtros e gerar a planilha?`, confirmLabel: 'Continuar' })) {
      void this.router.navigate(['/relatorios', record.id]);
    }
  }

  async remove(record: Report): Promise<void> {
    if (await this.confirm.ask({ title: `Deletar Relatório | ${record.name}`, message: 'Realmente deseja deletar este relatório?', confirmLabel: 'Deletar', danger: true })) {
      await this.store.remove(record);
    }
  }

  private async save(record: Report | null, value: ReportValue): Promise<void> {
    if (await this.store.save(record?.id ?? null, value)) this.aside.close('custom');
  }
}

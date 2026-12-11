import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ui } from '../../../../shared/ui/tw';
import { ReportFormComponent } from '../../components/report-form/report-form.component';
import { ReportStore } from '../../states/report.store';

/** Executa um relatório: escolhe as colunas e os filtros definidos nele e baixa a planilha. */
@Component({
  selector: 'app-report-runner',
  standalone: true,
  imports: [RouterLink, ReportFormComponent],
  providers: [ReportStore],
  templateUrl: './report-runner.component.html',
})
export class ReportRunnerComponent {
  readonly ui = ui;
  readonly store = inject(ReportStore);

  constructor() {
    void this.store.load(inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '');
  }
}

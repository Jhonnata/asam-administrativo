import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ui } from '@shared/ui/tw';
import { Report } from '../../models/reports.models';

/** Um cartão por relatório publicado, com o botão "Acessar Relatório". */
@Component({
  selector: 'app-report-cards',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './report-cards.component.html',
})
export class ReportCardsComponent {
  readonly reports = input.required<Report[]>();
  readonly loading = input(false);
  readonly ui = ui;
}

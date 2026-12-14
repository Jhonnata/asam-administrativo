import { Component, input, output } from '@angular/core';
import { SafeHtmlPipe } from '@algures/components';
import { ROW_ICONS } from '@shared/components/row-icons';
import { StatusFilter, StatusFilterComponent } from '@shared/components/status-filter/status-filter.component';
import { ExportFormat } from '@shared/records/records.models';
import { ui } from '@shared/ui/tw';

/**
 * Cartão de uma lista: avisos, barra (situação, filtros, botões) e a tabela. Só mostra e avisa.
 * Conteúdo: `[list-filters]`, `[list-tools]` e a tabela.
 */
@Component({
  selector: 'app-list-card',
  standalone: true,
  host: { class: 'contents' },
  imports: [StatusFilterComponent, SafeHtmlPipe],
  templateUrl: './list-card.component.html',
})
export class ListCardComponent {
  readonly notice = input<string | null>(null);
  readonly error = input<string | null>(null);
  /** `null` esconde o filtro de situação. */
  readonly status = input<StatusFilter | null>(null);
  readonly showDeleted = input(true);
  readonly exporting = input<ExportFormat | null>(null);
  readonly exportable = input(true);
  /** `null` esconde o botão de criar. */
  readonly createLabel = input<string | null>(null);

  readonly statusChange = output<StatusFilter>();
  readonly exportAs = output<ExportFormat>();
  readonly create = output<void>();

  readonly ui = ui;
  readonly icons = ROW_ICONS;
}

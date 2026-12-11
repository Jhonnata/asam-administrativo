import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, InputComponent, SelectBox } from '@algures/components';
import { formatDay, parseDay } from '../../../../core/format';
import { SafeHtmlPipe } from '../../../../shared/pipes/safe-html.pipe';
import { ui } from '../../../../shared/ui/tw';
import { FilterChange, ReportColumn, Widget } from '../../models/report-runner.models';

/** Filtros e colunas de um relatório, com o botão da planilha. */
@Component({
  selector: 'app-report-form',
  standalone: true,
  imports: [FormsModule, SelectBox, AlguresDatepickerComponent, InputComponent, SafeHtmlPipe],
  templateUrl: './report-form.component.html',
})
export class ReportFormComponent {
  readonly report = input.required<Record<string, any>>();
  readonly widgets = input.required<Widget[]>();
  readonly columns = input.required<ReportColumn[]>();
  readonly values = input.required<Record<string, string>>();
  readonly selected = input.required<string[]>();
  readonly busy = input(false);
  readonly canExport = input(false);

  readonly valueChange = output<FilterChange>();
  readonly columnToggle = output<string>();
  readonly download = output<void>();

  readonly ui = ui;

  label(widget: Widget): string { return widget.label ?? widget.title ?? widget.name ?? widget.field ?? widget.field1 ?? 'Filtro'; }
  day(value: unknown): Date | null { return parseDay(value); }
  stamp(date: Date | null): string { return formatDay(date); }
  set(field: string, value: unknown): void { this.valueChange.emit({ field, value }); }
}

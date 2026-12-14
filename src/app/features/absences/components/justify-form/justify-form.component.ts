import { Component, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent } from '@algures/components';
import { FloatingTextareaComponent } from '@shared/components/floating-textarea/floating-textarea.component';
import { ui } from '@shared/ui/tw';
import { dateOf, dayOf } from '@shared/utils/datepicker-dates';
import { AbsenceRow, Justification } from '../../models/absences.models';

/** "Justificar Falta(s)": o texto e o período em que ele vale para as próximas faltas. */
@Component({
  selector: 'app-justify-form',
  standalone: true,
  imports: [AlguresDatepickerComponent, FormsModule, FloatingTextareaComponent],
  templateUrl: './justify-form.component.html',
})
export class JustifyFormComponent implements OnInit {
  readonly row = input.required<AbsenceRow>();
  /** Sinais da store da página (o aside não recebe entradas novas depois de aberto). */
  readonly saving = input.required<Signal<boolean>>();
  readonly error = input.required<Signal<string | null>>();
  readonly submitted = output<Justification>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly dateOf = dateOf;
  readonly dayOf = dayOf;
  justified = '';
  from = '';
  to = '';

  ngOnInit(): void {
    const row = this.row();
    this.justified = row.justified ?? '';
    this.from = row.justified_from?.slice(0, 10) ?? '';
    this.to = row.justified_to?.slice(0, 10) ?? '';
  }

  submit(): void {
    this.submitted.emit({ justified: this.justified, from: this.from, to: this.to });
  }
}

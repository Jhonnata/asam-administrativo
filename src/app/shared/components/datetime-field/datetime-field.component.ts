import { Component, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, AlguresTimepickerComponent } from '@algures/components';
import { fromDate, timeOf, toDate } from '@shared/utils/form-dates';

/** Data e hora: o dia vem do seletor e a hora do campo ao lado ("2026-03-10T14:00"). */
@Component({
  selector: 'app-datetime-field',
  standalone: true,
  imports: [FormsModule, AlguresDatepickerComponent, AlguresTimepickerComponent],
  templateUrl: './datetime-field.component.html',
})
export class DatetimeFieldComponent {
  readonly label = input.required<string>();
  readonly name = input.required<string>();
  readonly value = model('');

  readonly toDate = toDate;
  readonly timeOf = timeOf;

  setDay(date: Date | null): void {
    const day = fromDate(date);
    this.value.set(day ? `${day}T${timeOf(this.value()) || '08:00'}` : '');
  }

  setTime(time: string): void {
    const day = fromDate(toDate(this.value()));
    if (day) this.value.set(`${day}T${time || '00:00'}`);
  }
}

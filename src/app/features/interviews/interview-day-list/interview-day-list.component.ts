import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent } from '@algures/components';
import { AsamCalendarEvent } from '../../../shared/components/asam-calendar/asam-calendar.component';
import { InterviewCardComponent } from '../interview-card/interview-card.component';
import { InterviewData } from '../models/interview.models';

/** Sem acentos e em minúsculas, para "joao" encontrar "JOÃO". */
const plain = (value: unknown): string => String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Lista do "mais +N": todas as entrevistas de um dia, no painel lateral, com filtro por nome, CPF e e-mail. */
@Component({
  selector: 'app-interview-day-list',
  standalone: true,
  imports: [FormsModule, InputComponent, InterviewCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './interview-day-list.component.html',
})
export class InterviewDayListComponent {
  readonly events = input<AsamCalendarEvent<InterviewData>[]>([]);
  readonly open = output<AsamCalendarEvent<InterviewData>>();
  readonly term = signal('');

  /** O CPF é comparado só pelos números, com ou sem pontos. */
  readonly filtered = computed(() => {
    const term = plain(this.term());
    if (!term) return this.events();
    const digits = /^[\d.\-\s]+$/.test(term) ? term.replace(/\D/g, '') : '';
    return this.events().filter(event => {
      const person = event.data?.row.person;
      if (digits && String(person?.cpf ?? '').replace(/\D/g, '').includes(digits)) return true;
      return plain(event.title).includes(term) || plain(person?.email).includes(term);
    });
  });
}

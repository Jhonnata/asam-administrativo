import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AsamCalendarEvent } from '../../../../shared/components/asam-calendar/asam-calendar.component';
import { InterviewData } from '../../models/interview.models';

/** Cartão de uma entrevista: nome, CPF, horário, quem criou e quem editou. Sem `event`, é o modelo do "clique e arraste". */
@Component({
  selector: 'app-interview-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './interview-card.component.html',
  styleUrl: './interview-card.component.css',
})
export class InterviewCardComponent {
  readonly event = input<AsamCalendarEvent<InterviewData> | null>(null);
}

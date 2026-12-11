import { Component, input } from '@angular/core';
import { InterviewHistoryEntry } from '../../models/interview.models';

/** Quem mudou o quê na entrevista. Sem alterações (ou sem acesso a elas), não aparece. */
@Component({
  selector: 'app-interview-history',
  standalone: true,
  templateUrl: './interview-history.component.html',
  styleUrl: './interview-history.component.css',
})
export class InterviewHistoryComponent {
  readonly entries = input<InterviewHistoryEntry[]>([]);
}

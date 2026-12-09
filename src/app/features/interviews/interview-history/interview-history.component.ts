import { Component, inject, input, OnInit, signal } from '@angular/core';
import { InterviewHistoryEntry } from '../models/interview.models';
import { InterviewService } from '../services/interview.service';

/** Quem mudou o quê na entrevista. Sem alterações (ou sem acesso a elas), não aparece. */
@Component({
  selector: 'app-interview-history',
  standalone: true,
  templateUrl: './interview-history.component.html',
  styleUrl: './interview-history.component.css',
})
export class InterviewHistoryComponent implements OnInit {
  readonly interviewId = input.required<string>();
  readonly entries = signal<InterviewHistoryEntry[]>([]);
  private readonly service = inject(InterviewService);

  ngOnInit(): void {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      this.entries.set(await this.service.history(this.interviewId()));
    } catch {
      this.entries.set([]);
    }
  }
}

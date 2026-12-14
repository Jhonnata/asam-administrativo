import { Component, input } from '@angular/core';
import { SafeHtmlPipe } from '@shared/pipes/safe-html.pipe';
import { Answers } from '../../models/subscriber-profile.models';

/** As questões de um teste de conhecimento com o que o inscrito respondeu, inclusive o texto das questões abertas. */
@Component({
  selector: 'app-knowledge-answers',
  standalone: true,
  imports: [SafeHtmlPipe],
  templateUrl: './knowledge-answers.component.html',
})
export class KnowledgeAnswersComponent {
  readonly result = input.required<Answers>();

  tone(score: number, points: number): string { return score >= points ? 'text-teal' : score > 0 ? 'text-warn' : 'text-bad'; }
}

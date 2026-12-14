import { Component, input, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { tag, ui } from '@shared/ui/tw';
import { GivenAnswer, Review } from '../../models/games.models';

/** As respostas de um aprendiz; as abertas recebem nota e observação. */
@Component({ selector: 'app-answers-review', standalone: true, imports: [FormsModule], templateUrl: './answers-review.component.html' })
export class AnswersReviewComponent {
  readonly review = input.required<Signal<Review | null>>();
  readonly loading = input.required<Signal<boolean>>();
  readonly saving = input.required<Signal<boolean>>();
  readonly error = input.required<Signal<string | null>>();
  readonly canGrade = input(false);
  readonly graded = output<{ uuid: string; grade: number; note: string }>();

  readonly ui = ui;
  readonly tag = tag;
  private readonly drafts = new Map<string, { grade: number | null; note: string }>();

  draft(answer: GivenAnswer): { grade: number | null; note: string } {
    let value = this.drafts.get(answer.uuid);
    if (!value) this.drafts.set(answer.uuid, (value = { grade: answer.grade, note: answer.note ?? '' }));
    return value;
  }

  save(answer: GivenAnswer): void {
    const { grade, note } = this.draft(answer);
    if (grade !== null) this.graded.emit({ uuid: answer.uuid, grade: Number(grade), note });
  }
}

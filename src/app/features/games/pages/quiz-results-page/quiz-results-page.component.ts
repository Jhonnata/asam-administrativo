import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ui } from '@shared/ui/tw';
import { AnswersReviewComponent } from '../../components/answers-review/answers-review.component';
import { ParticipantTableComponent } from '../../components/participant-table/participant-table.component';
import { RankingTableComponent } from '../../components/ranking-table/ranking-table.component';
import { Participant } from '../../models/games.models';
import { QuizResultsStore } from '../../states/quiz-results.store';

/** Participantes, ranking e correção de um quiz. */
@Component({
  selector: 'app-quiz-results-page',
  standalone: true,
  imports: [RouterLink, ParticipantTableComponent, RankingTableComponent],
  providers: [QuizResultsStore],
  templateUrl: './quiz-results-page.component.html',
})
export class QuizResultsPageComponent {
  readonly ui = ui;
  readonly store = inject(QuizResultsStore);
  private readonly aside = inject(AsideService);
  readonly tab = signal<'participants' | 'ranking'>('participants');

  constructor() {
    void this.store.load(inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '');
  }

  review(participant: Participant): void {
    void this.store.open(participant.apprentice.id);
    this.aside.open(AnswersReviewComponent, {
      inputs: { review: this.store.review, loading: this.store.reviewing, saving: this.store.saving, error: this.store.reviewError, canGrade: this.store.canGrade() },
      outputs: { graded: (value: { uuid: string; grade: number; note: string }) => void this.store.grade(value.uuid, value.grade, value.note) },
      title: `Respostas · ${participant.apprentice.name}`, target: 'custom', size: EAsideCustomSize.w50, id: `answers-${participant.apprentice.id}`,
    });
  }
}

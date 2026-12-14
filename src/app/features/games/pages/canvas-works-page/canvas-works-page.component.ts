import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ui } from '@shared/ui/tw';
import { RankingTableComponent } from '../../components/ranking-table/ranking-table.component';
import { WorkGradeComponent } from '../../components/work-grade/work-grade.component';
import { WorkTableComponent } from '../../components/work-table/work-table.component';
import { RankingEntry, Work } from '../../models/games.models';
import { CanvasWorksStore } from '../../states/canvas-works.store';

/** Trabalhos, notas e ranking de um canvas. */
@Component({
  selector: 'app-canvas-works-page',
  standalone: true,
  imports: [RouterLink, WorkTableComponent, RankingTableComponent],
  providers: [CanvasWorksStore],
  templateUrl: './canvas-works-page.component.html',
})
export class CanvasWorksPageComponent {
  readonly ui = ui;
  readonly store = inject(CanvasWorksStore);
  private readonly aside = inject(AsideService);
  readonly tab = signal<'works' | 'ranking'>('works');
  readonly ranking = computed<RankingEntry[]>(() => this.store.ranking()
    .map((work, index) => ({ position: index + 1, apprentice_id: work.apprentice.id, name: work.apprentice.name, avatar: null, score: work.score })));

  constructor() {
    void this.store.load(inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '');
  }

  grade(work: Work): void {
    this.store.clearFormError();
    this.aside.open(WorkGradeComponent, {
      inputs: { score: work.score, editable: work.editable, points: this.store.points(), saving: this.store.saving, error: this.store.formError },
      outputs: {
        submitted: async (value: { score: number; editable: boolean }) => { if (await this.store.grade(work.uuid, Number(value.score), value.editable)) this.aside.close('custom'); },
        cancelled: () => this.aside.close('custom'),
      },
      title: `Avaliar · ${work.apprentice.name}`, target: 'custom', size: EAsideCustomSize.w30, id: `work-${work.uuid}`,
    });
  }
}

import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PillSelectComponent } from '@algures/components';
import { map } from 'rxjs';
import { save } from '../../../../shared/utils/table-export';
import { textPdf } from '../../../../shared/utils/text-pdf';
import { tag, ui } from '../../../../shared/ui/tw';
import { SubjectCardComponent } from '../../components/subject-card/subject-card.component';
import { StatTileComponent } from '../../components/stat-tile/stat-tile.component';
import { SubjectTableComponent } from '../../components/subject-table/subject-table.component';
import { SubscriberHeroComponent } from '../../components/subscriber-hero/subscriber-hero.component';
import { percent, performanceTone, reportCardPdf, score } from '../../models/class-card.models';
import { ClassCardStore } from '../../states/class-card.store';
import { PublicId } from '../../../../core/public-id';

/** Boletim do aprendiz na turma (`/turmas/:id/aprendizes/:apprentice/boletim`), em cartões ou em tabelas. */
@Component({
  selector: 'app-subscriber-report-card-page',
  standalone: true,
  imports: [RouterLink, PillSelectComponent, SubjectCardComponent, SubjectTableComponent, StatTileComponent, SubscriberHeroComponent],
  providers: [ClassCardStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './subscriber-report-card-page.component.html',
  styleUrl: './subscriber-report-card-page.component.css',
})
export class SubscriberReportCardPageComponent {
  readonly ui = ui;
  readonly tag = tag;
  readonly percent = percent;
  readonly score = score;
  readonly store = inject(ClassCardStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly classId = toSignal(this.route.paramMap.pipe(map(params => params.get('id') ?? '')), { initialValue: '' });
  readonly apprenticeId = toSignal(this.route.paramMap.pipe(map(params => params.get('apprentice') ?? '')), { initialValue: '' });
  readonly views = [{ id: 'cards', text: 'Cartões' }, { id: 'table', text: 'Tabelas' }];
  readonly view = signal<'cards' | 'table'>('cards');
  readonly tone = computed(() => performanceTone(this.store.card()?.general.performance ?? 0));

  constructor() {
    effect(() => {
      const classId = this.classId();
      const apprenticeId = this.apprenticeId();
      untracked(() => void this.store.load(classId, apprenticeId, 'boletim'));
    });
  }

  choose(apprenticeId: PublicId): void {
    void this.router.navigate(['/turmas', this.classId(), 'aprendizes', apprenticeId, 'boletim']);
  }

  pdf(): void {
    const card = this.store.card();
    if (card) save(new Blob([textPdf(reportCardPdf(card))], { type: 'application/pdf' }), `boletim-${card.apprentice.id}-turma-${card.class.id}.pdf`);
  }
}

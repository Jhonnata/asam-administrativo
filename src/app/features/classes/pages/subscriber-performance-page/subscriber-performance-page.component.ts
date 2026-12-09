import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AsideService, EAsideCustomSize, PillSelectComponent } from '@algures/components';
import { map } from 'rxjs';
import { apiErrorMessage } from '../../../../core/api-error';
import { tag, ui } from '../../../../shared/ui/tw';
import { save } from '../../../../shared/utils/table-export';
import { textPdf } from '../../../../shared/utils/text-pdf';
import { formatCpf } from '../../../apprentices/models/apprentice.models';
import { printApprenticeRecord } from '../../../apprentices/models/apprentice-record';
import { CertificateIssueComponent } from '../../components/certificate-issue/certificate-issue.component';
import { PerformanceRingComponent } from '../../components/performance-ring/performance-ring.component';
import { StatTileComponent } from '../../components/stat-tile/stat-tile.component';
import { SubjectBarsComponent } from '../../components/subject-bars/subject-bars.component';
import { SubjectCardComponent } from '../../components/subject-card/subject-card.component';
import { SubjectTableComponent } from '../../components/subject-table/subject-table.component';
import { SubscriberHeroComponent } from '../../components/subscriber-hero/subscriber-hero.component';
import { percent, performancePdf, score } from '../../models/class-card.models';
import { ClassCardStore } from '../../states/class-card.store';

type View = 'cards' | 'chart' | 'table';

/**
 * Desempenho do aprendiz na turma (`/turmas/:id/aprendizes/:apprentice/desempenho`): dados dele, desempenho geral,
 * a descrição que a turma escreveu e cada atividade em cartões, gráfico ou tabela. Ficha completa e certificado a um clique.
 */
@Component({
  selector: 'app-subscriber-performance-page',
  standalone: true,
  imports: [FormsModule, RouterLink, PillSelectComponent, PerformanceRingComponent, StatTileComponent, SubjectBarsComponent, SubjectCardComponent, SubjectTableComponent, SubscriberHeroComponent],
  providers: [ClassCardStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './subscriber-performance-page.component.html',
  styleUrl: './subscriber-performance-page.component.css',
})
export class SubscriberPerformancePageComponent {
  readonly ui = ui;
  readonly tag = tag;
  readonly percent = percent;
  readonly score = score;
  readonly formatCpf = formatCpf;
  readonly store = inject(ClassCardStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly aside = inject(AsideService);

  readonly classId = toSignal(this.route.paramMap.pipe(map(params => params.get('id') ?? '')), { initialValue: '' });
  readonly apprenticeId = toSignal(this.route.paramMap.pipe(map(params => Number(params.get('apprentice')))), { initialValue: 0 });
  readonly views = [{ id: 'cards', text: 'Cartões' }, { id: 'chart', text: 'Gráfico' }, { id: 'table', text: 'Tabelas' }];
  readonly view = signal<View>('cards');
  readonly editing = signal(false);
  readonly draft = signal('');
  readonly recording = signal(false);
  readonly recordError = signal<string | null>(null);
  readonly address = computed(() => {
    const person = this.store.card()?.apprentice;
    return person ? [person.address, person.address_number, person.address_city].filter(Boolean).join(', ') || '—' : '—';
  });

  constructor() {
    effect(() => {
      const classId = this.classId();
      const apprenticeId = this.apprenticeId();
      untracked(() => {
        this.editing.set(false);
        void this.store.load(classId, apprenticeId, 'desempenho');
      });
    });
  }

  choose(apprenticeId: number): void {
    void this.router.navigate(['/turmas', this.classId(), 'aprendizes', apprenticeId, 'desempenho']);
  }

  pdf(): void {
    const card = this.store.card();
    if (card) save(new Blob([textPdf(performancePdf(card))], { type: 'application/pdf' }), `desempenho-${card.apprentice.id}-turma-${card.class.id}.pdf`);
  }

  async record(): Promise<void> {
    this.recording.set(true);
    this.recordError.set(null);
    try {
      await printApprenticeRecord(this.http, this.apprenticeId());
    } catch (error: unknown) {
      this.recordError.set(apiErrorMessage(error, 'Não foi possível gerar a ficha.'));
    } finally {
      this.recording.set(false);
    }
  }

  certificate(): void {
    const card = this.store.card();
    if (!card) return;
    this.aside.open(CertificateIssueComponent, {
      inputs: { classId: card.class.id, apprenticeId: card.apprentice.id },
      outputs: { issued: () => void this.store.load(card.class.id, card.apprentice.id, 'desempenho') },
      title: `Gerar certificado · ${card.apprentice.name}`, target: 'custom', size: EAsideCustomSize.w50, id: `certificate-${card.class.id}-${card.apprentice.id}`,
    });
  }

  edit(): void {
    this.draft.set(this.store.card()?.performance_description ?? '');
    this.editing.set(true);
  }

  async saveDescription(): Promise<void> {
    if (await this.store.saveDescription(this.classId(), this.apprenticeId(), this.draft())) this.editing.set(false);
  }
}

import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { PillSelectComponent } from '@algures/components';
import { shortDate } from '../../../../core/format';
import { tag } from '../../../../shared/ui/tw';
import { CardClassroom, examScore, percent, performanceTone, score, SHEET_LABEL, SheetStatus, situation } from '../../models/class-card.models';
import { PerformanceRingComponent } from '../performance-ring/performance-ring.component';

/**
 * Cartão de uma atividade socioeducativa. No boletim mostra as notas e os encontros da disciplina;
 * no desempenho, o conceito e a descrição que a turma definiu para a faixa de desempenho.
 */
@Component({
  selector: 'app-subject-card',
  standalone: true,
  imports: [PillSelectComponent, PerformanceRingComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './subject-card.component.html',
  styleUrl: './subject-card.component.css',
})
export class SubjectCardComponent {
  readonly room = input.required<CardClassroom>();
  readonly mode = input<'boletim' | 'desempenho'>('boletim');

  readonly tag = tag;
  readonly percent = percent;
  readonly score = score;
  readonly examScore = examScore;
  readonly date = (value: string | null) => shortDate(value);
  readonly sheetLabel = (status: SheetStatus) => SHEET_LABEL[status];
  readonly sheetTone = (status: SheetStatus) => (status === 'present' ? 'g' : status === 'absent' ? 'r' : 'n');
  readonly tone = computed(() => performanceTone(this.room().performance));
  readonly situation = computed(() => situation(this.room()));
  readonly section = signal<'exams' | 'sheets' | null>('exams');
  readonly sections = computed(() => [
    { id: 'exams', text: `Avaliações (${this.room().exams.length})` },
    { id: 'sheets', text: `Encontros (${this.room().sheets.length})` },
  ]);
}

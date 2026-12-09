import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CardClassroom, percent, performanceTone, score, TONE_COLOR } from '../../models/class-card.models';

/** Desempenho de cada atividade em barras horizontais (0 a 100), com a nota média e a presença ao lado. */
@Component({
  selector: 'app-subject-bars',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './subject-bars.component.html',
  styleUrl: './subject-bars.component.css',
})
export class SubjectBarsComponent {
  readonly rooms = input.required<CardClassroom[]>();
  readonly percent = percent;
  readonly score = score;
  readonly color = (value: number) => TONE_COLOR[performanceTone(value)];
  readonly width = (value: number) => Math.max(0, Math.min(100, value || 0));
}

import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { performanceTone, TONE_COLOR } from '../../models/class-card.models';

/** Rosca de porcentagem (0 a 100); a cor segue o desempenho (verde, âmbar, vermelho). */
@Component({
  selector: 'app-performance-ring',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './performance-ring.component.html',
  styleUrl: './performance-ring.component.css',
})
export class PerformanceRingComponent {
  readonly value = input.required<number>();
  readonly size = input(72);
  readonly radius = 42;
  readonly circumference = 2 * Math.PI * this.radius;
  readonly clamped = computed(() => Math.max(0, Math.min(100, this.value() || 0)));
  readonly offset = computed(() => this.circumference * (1 - this.clamped() / 100));
  readonly color = computed(() => TONE_COLOR[performanceTone(this.clamped())]);
}

import { Component, computed, input } from '@angular/core';
import { tag } from '@shared/ui/tw';
import { LEVELS } from '../../configs/personality-report.configs';
import { FactorScore } from '../../models/personality-report.models';

const CENTER = { x: 180, y: 135 };
const RADIUS = 92;
const MAX = 5;

/**
 * Big Five: o desenho do perfil nos cinco fatores (radar) e, abaixo, cada fator com a nota, a média dos candidatos do
 * processo e o que aquele nível costuma significar.
 */
@Component({
  selector: 'app-big-five-chart',
  standalone: true,
  templateUrl: './big-five-chart.component.html',
})
export class BigFiveChartComponent {
  readonly tag = tag;
  readonly levels = LEVELS;
  readonly center = CENTER;

  readonly factors = input.required<FactorScore[]>();
  readonly compared = input(false);

  readonly rings = computed(() => [1, 2, 3, 4, 5].map(value => this.polygon(this.factors().map(() => value))));
  readonly candidate = computed(() => this.polygon(this.factors().map(factor => factor.score)));
  readonly group = computed(() => this.compared() ? this.polygon(this.factors().map(factor => factor.group_average ?? 0)) : null);

  /** Eixo, ponto da nota e posição do rótulo de cada fator. */
  readonly spokes = computed(() => this.factors().map((factor, index) => {
    const label = this.point(index, MAX + 1.15);
    return {
      factor,
      end: this.point(index, MAX),
      dot: this.point(index, factor.score),
      label,
      anchor: Math.abs(label.x - CENTER.x) < 12 ? 'middle' : label.x > CENTER.x ? 'start' : 'end',
    };
  }));

  number(value: number): string { return value.toFixed(1).replace('.', ','); }
  position(value: number): number { return Math.max(0, Math.min(100, (value / MAX) * 100)); }

  private point(index: number, value: number): { x: number; y: number } {
    const angle = (Math.PI * 2 * index) / (this.factors().length || 1) - Math.PI / 2;
    const distance = (value / MAX) * RADIUS;
    return { x: +(CENTER.x + Math.cos(angle) * distance).toFixed(1), y: +(CENTER.y + Math.sin(angle) * distance).toFixed(1) };
  }

  private polygon(values: number[]): string {
    return values.map((value, index) => { const point = this.point(index, value); return `${point.x},${point.y}`; }).join(' ');
  }
}

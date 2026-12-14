import { Component, computed, input } from '@angular/core';
import { CLARITY, TYPE_TABLE } from '../../configs/personality-report.configs';
import { Axis, Pole, TypeTotal } from '../../models/personality-report.models';

/**
 * MBTI: as quatro letras do tipo, cada par com a força da preferência e a tabela dos 16 tipos com quantos candidatos do
 * processo caíram em cada um.
 */
@Component({
  selector: 'app-mbti-chart',
  standalone: true,
  templateUrl: './mbti-chart.component.html',
})
export class MbtiChartComponent {
  readonly clarity = CLARITY;

  readonly code = input.required<string>();
  readonly axes = input.required<Axis[]>();
  readonly types = input<TypeTotal[]>([]);
  readonly groupSize = input(0);

  readonly letters = computed(() => this.axes().map(axis => this.preferred(axis)));

  /** A tabela na ordem clássica, com a intensidade proporcional ao tipo mais comum. */
  readonly table = computed(() => {
    const byCode = new Map(this.types().map(type => [type.code, type]));
    const most = Math.max(1, ...this.types().map(type => type.total));
    return TYPE_TABLE.flatMap(code => {
      const type = byCode.get(code);
      return type ? [{ ...type, strength: Math.round((type.total / most) * 26) }] : [];
    });
  });

  preferred(axis: Axis): Pole { return axis.poles.find(pole => pole.letter === axis.preferred) ?? axis.poles[0]; }
  percent(value: number): string { return `${Math.round(value)}%`; }
}

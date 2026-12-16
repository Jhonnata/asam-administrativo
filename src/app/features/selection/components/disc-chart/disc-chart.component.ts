import { Component, computed, input } from '@angular/core';
import { PROFILE_TEXTS } from '../../configs/personality-texts.configs';

const CENTER = { x: 150, y: 125 };
const RADIUS = 88;
const ORDER = ['D', 'I', 'S', 'C'];
/** Cor de cada fator, a mesma no gráfico, nas barras e nos cartões. */
const TONE: Record<string, { fill: string; bar: string; text: string }> = {
  D: { fill: 'fill-red-500', bar: 'bg-red-500', text: 'text-red-600' },
  I: { fill: 'fill-amber-500', bar: 'bg-amber-500', text: 'text-amber-600' },
  S: { fill: 'fill-emerald-500', bar: 'bg-emerald-500', text: 'text-emerald-600' },
  C: { fill: 'fill-sky-500', bar: 'bg-sky-500', text: 'text-sky-600' },
};

export interface DiscFactor { key: string; name: string; title: string; description: string; percent: number }

/**
 * DISC: o desenho do perfil nos quatro fatores (radar), o fator dominante e, abaixo, cada fator com a parte das respostas
 * que ele recebeu e o que costuma significar, mais as combinações entre eles.
 */
@Component({
  selector: 'app-disc-chart',
  standalone: true,
  templateUrl: './disc-chart.component.html',
})
export class DiscChartComponent {
  readonly center = CENTER;
  readonly tone = TONE;

  readonly averages = input.required<Record<string, number | string>>();
  readonly combinations = input<Record<string, number | string> | null>(null);

  readonly factors = computed<DiscFactor[]>(() => ORDER.map(key => ({
    key,
    name: PROFILE_TEXTS[key]?.name ?? key,
    title: PROFILE_TEXTS[key]?.title ?? '',
    description: PROFILE_TEXTS[key]?.description ?? '',
    percent: Number(this.averages()[key] ?? 0),
  })));
  readonly dominant = computed(() => [...this.factors()].sort((a, b) => b.percent - a.percent)[0]);
  /** O radar vai até a dezena acima do maior valor (no mínimo 40), para o desenho não ficar pequeno. */
  readonly scale = computed(() => Math.max(40, Math.ceil(Math.max(...this.factors().map(factor => factor.percent)) / 10) * 10));
  readonly rings = computed(() => [0.25, 0.5, 0.75, 1].map(step => ({ points: this.polygon(this.factors().map(() => this.scale() * step)), label: Math.round(this.scale() * step) })));
  readonly candidate = computed(() => this.polygon(this.factors().map(factor => factor.percent)));
  readonly spokes = computed(() => this.factors().map((factor, index) => ({
    factor, end: this.point(index, this.scale()), dot: this.point(index, factor.percent), label: this.point(index, this.scale() * 1.18),
    anchor: Math.abs(this.point(index, this.scale() * 1.18).x - CENTER.x) < 12 ? 'middle' : this.point(index, this.scale()).x > CENTER.x ? 'start' : 'end',
  })));
  /** As combinações do maior para o menor; as três primeiras ganham destaque. */
  readonly pairs = computed(() => Object.entries(this.combinations() ?? {})
    .map(([name, value]) => ({ name, percent: Number(value) }))
    .sort((a, b) => b.percent - a.percent));

  position(value: number): number { return Math.max(0, Math.min(100, value)); }

  private point(index: number, value: number): { x: number; y: number } {
    const angle = (Math.PI * 2 * index) / ORDER.length - Math.PI / 2;
    const distance = (value / this.scale()) * RADIUS;
    return { x: +(CENTER.x + Math.cos(angle) * distance).toFixed(1), y: +(CENTER.y + Math.sin(angle) * distance).toFixed(1) };
  }

  private polygon(values: number[]): string {
    return values.map((value, index) => { const point = this.point(index, value); return `${point.x},${point.y}`; }).join(' ');
  }
}

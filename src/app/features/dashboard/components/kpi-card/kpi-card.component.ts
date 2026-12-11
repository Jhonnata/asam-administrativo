import { Component, input } from '@angular/core';

/** Cartão de indicador (mesmo do dashprocess). */
@Component({
  selector: 'app-kpi-card',
  standalone: true,
  host: { class: 'block min-w-0' },
  templateUrl: './kpi-card.component.html',
})
export class KpiCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly icon = input('');
  readonly iconBg = input('');
  readonly iconColor = input('currentColor');
  readonly valSize = input('26px');
  readonly valColor = input('var(--color-ink)');
  readonly trend = input('');
  readonly trendDir = input<'up' | 'dn' | 'eq'>('up');
  readonly sub = input('');

  /** Selo de variação: verde (sobe), vermelho (desce) ou neutro. */
  pct(): string {
    const tone = { up: 'bg-ok-bg text-ok', dn: 'bg-bad-bg text-bad', eq: 'bg-chip text-ink-2' }[this.trendDir()];
    return `inline-flex items-center text-[11px] font-semibold py-0.5 px-[7px] rounded-[20px] max-md:text-[10px] max-md:py-px max-md:px-1.5 ${tone}`;
  }
}

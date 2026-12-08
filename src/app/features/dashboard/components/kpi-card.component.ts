import { Component, input } from '@angular/core';

/** Cartão de indicador (mesmo do dashprocess). */
@Component({
  selector: 'app-kpi-card',
  standalone: true,
  host: { class: 'block min-w-0' },
  template: `
    <div class="h-full bg-card border border-line rounded-[10px] py-4 px-[18px] max-md:py-3 max-md:px-[13px]">
      @if (iconBg()) {
        <div class="size-[34px] rounded-[8px] flex items-center justify-center mb-2.5 [&_svg]:size-[17px] max-md:size-[30px] max-md:mb-2 max-md:[&_svg]:size-[15px]" [style.background]="iconBg()" [style.color]="iconColor()">
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
            @switch (icon()) {
              @case ('users') { <circle cx="9" cy="8" r="3.5"/><path d="M2.5 20v-1a6.5 6.5 0 0113 0v1M16 4.5a3.5 3.5 0 010 7M18 14a5 5 0 013.5 5v1"/> }
              @case ('building') { <path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/> }
              @case ('calendar') { <rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/> }
              @case ('chat') { <path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z"/> }
              @case ('filter') { <path d="M3 4h18l-7 8.5V19l-4 2v-8.5L3 4z"/> }
              @default { <circle cx="12" cy="12" r="4"/> }
            }
          </svg>
        </div>
      }
      <div class="text-[12px] font-medium text-ink-2 mb-1 max-md:text-[11px] max-md:leading-[1.3]">{{ label() }}</div>
      <div class="text-[26px] font-bold text-ink leading-[1.1] tracking-[-.5px] whitespace-nowrap overflow-hidden text-ellipsis max-md:text-[22px]!" [style.font-size]="valSize()" [style.color]="valColor()">{{ value() }}</div>
      @if (sub() || trend()) {
        <div class="flex items-center flex-wrap gap-1.5 mt-1.5 max-md:gap-1 max-md:mt-[5px]">
          @if (trend()) {<span [class]="pct()">{{ trend() }}</span>}
          @if (sub()) {<span class="text-[11px] text-ink-3 max-md:text-[10.5px] max-md:leading-[1.35]">{{ sub() }}</span>}
        </div>
      }
      <ng-content />
    </div>
  `,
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

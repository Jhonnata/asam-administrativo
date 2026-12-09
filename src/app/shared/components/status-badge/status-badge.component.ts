import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { StatusCatalogs } from '../../services/status-catalogs';

/** Selo de um status de catálogo da API (`grid/catalogs/{catalog}`), com o texto e a cor cadastrados. */
@Component({
  selector: 'app-status-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [style.--status-color]="status().color" [class.plain]="!status().color" [attr.data-status]="status().value">{{ status().text }}</span>`,
  styles: `
    :host { display: inline-flex; min-width: 0; }
    .badge { display: inline-flex; align-items: center; max-width: 100%; padding: 3px 8px; border-radius: 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      font-size: 11px; font-weight: 600; line-height: 1.2; color: var(--status-color); background: color-mix(in srgb, var(--status-color) 12%, transparent); }
    .badge.plain { color: var(--color-ink-2); background: var(--color-chip); }
  `,
})
export class StatusBadgeComponent {
  private readonly catalogs = inject(StatusCatalogs);
  readonly catalog = input.required<string>();
  readonly value = input<unknown>(null);
  readonly status = computed(() => this.catalogs.find(this.catalog(), this.value()));
}

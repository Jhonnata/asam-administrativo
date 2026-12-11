import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { StatusCatalogs } from '../../services/status-catalogs';

/** Selo de um status de catálogo da API (`grid/catalogs/{catalog}`), com o texto e a cor cadastrados. */
@Component({
  selector: 'app-status-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './status-badge.component.html',
  styleUrl: './status-badge.component.css',
})
export class StatusBadgeComponent {
  private readonly catalogs = inject(StatusCatalogs);
  readonly catalog = input.required<string>();
  readonly value = input<unknown>(null);
  readonly status = computed(() => this.catalogs.find(this.catalog(), this.value()));
}
